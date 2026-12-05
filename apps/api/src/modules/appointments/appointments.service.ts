import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { ApiError } from '../../common/errors/api-error';
import { uuidv7 } from '../../common/ids';
import { DatabaseService } from '../../database/database.service';
import { AuditService } from '../audit/audit.service';
import type { RequestMeta } from '../auth/auth.service';
import type {
  AgentDirectoryEntry,
  AgentRatingView,
  AgentProfileView,
  AppointAgentInput,
  AppointmentResult,
  CaseAgentRatingView,
  CreateAgentProfileInput,
  RateAgentInput,
} from './appointments.dto';

interface DirectoryRow {
  id: string;
  tenant_id: string;
  user_id: string;
  agency_name: string;
  location: string;
  service_area: string | null;
  languages: string | null;
  licence_status: 'SIMULATED' | 'VERIFIED';
  rating_average: string | null;
  rating_count: number;
  recent_ratings: AgentRatingView[] | null;
}

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  /**
   * The one deliberate cross-tenant read. It goes through a SECURITY DEFINER
   * function that returns only published, curated columns — never email,
   * TPIN, documents or assessments.
   */
  async listDirectory(): Promise<AgentDirectoryEntry[]> {
    const { rows } = await sql<DirectoryRow>`select * from published_agent_directory()`.execute(
      this.db.kysely,
    );
    return rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      agencyName: row.agency_name,
      location: row.location,
      serviceArea: row.service_area,
      languages: row.languages,
      licenceStatus: row.licence_status,
      licenceNotice: 'Simulated, pending ZRA API',
      ratingAverage: row.rating_average === null ? null : Number(row.rating_average),
      ratingCount: row.rating_count,
      recentRatings: row.recent_ratings ?? [],
    }));
  }

  /** An agency publishes or updates its own directory card. */
  async upsertProfile(
    tenantId: string,
    actorUserId: string,
    input: CreateAgentProfileInput,
    meta: RequestMeta,
  ): Promise<AgentProfileView> {
    return this.db.withTenant(tenantId, async (trx) => {
      const id = uuidv7();
      await trx
        .insertInto('agent_profiles')
        .values({
          id,
          tenant_id: tenantId,
          user_id: actorUserId,
          agency_name: input.agencyName,
          location: input.location,
          service_area: input.serviceArea ?? null,
          languages: input.languages ?? null,
          notes: input.notes ?? null,
          is_published: true,
        })
        .onConflict((oc) =>
          oc.column('user_id').doUpdateSet({
            agency_name: input.agencyName,
            location: input.location,
            service_area: input.serviceArea ?? null,
            languages: input.languages ?? null,
            notes: input.notes ?? null,
            is_published: true,
            updated_at: new Date(),
          }),
        )
        .execute();

      await this.audit.recordInTransaction(trx, {
        tenantId,
        actorUserId,
        action: 'agent_profile.published',
        entityType: 'agent_profile',
        entityId: id,
        metadata: { agencyName: input.agencyName },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });

      const row = await trx
        .selectFrom('agent_profiles')
        .select([
          'id',
          'agency_name',
          'location',
          'service_area',
          'languages',
          'notes',
          'is_published',
          'licence_status',
        ])
        .where('user_id', '=', actorUserId)
        .executeTakeFirstOrThrow();

      return {
        id: row.id,
        agencyName: row.agency_name,
        location: row.location,
        serviceArea: row.service_area,
        languages: row.languages,
        notes: row.notes,
        isPublished: row.is_published,
        licenceStatus: row.licence_status,
      };
    });
  }

  /** Whether the importer can rate the agent on this case, or what they already said. */
  async caseRating(
    tenantId: string,
    importerUserId: string,
    caseId: string,
  ): Promise<CaseAgentRatingView> {
    return this.db.withTenant(tenantId, async (trx) => {
      const found = await this.ratableCase(trx, importerUserId, caseId);
      const existing = await trx
        .selectFrom('agent_ratings')
        .select(['rating', 'comment', 'created_at'])
        .where('shipment_id', '=', caseId)
        .executeTakeFirst();
      const agencyName = found.agencyName;
      if (existing) {
        return {
          canRate: false,
          reason: null,
          agencyName,
          rating: {
            rating: existing.rating,
            comment: existing.comment,
            createdAt: new Date(existing.created_at as unknown as string).toISOString(),
          },
        };
      }
      if (found.stage !== 'delivered') {
        return {
          canRate: false,
          reason: 'Ratings open once the case is delivered.',
          agencyName,
          rating: null,
        };
      }
      return { canRate: true, reason: null, agencyName, rating: null };
    });
  }

  /** One rating per delivered case, from the importer on it. Stored as a non-sample row. */
  async rateCase(
    tenantId: string,
    importerUserId: string,
    caseId: string,
    input: RateAgentInput,
  ): Promise<CaseAgentRatingView> {
    await this.db.withTenant(tenantId, async (trx) => {
      const found = await this.ratableCase(trx, importerUserId, caseId);
      if (found.stage !== 'delivered') {
        throw ApiError.conflict('Ratings open once the case is delivered');
      }
      const id = uuidv7();
      try {
        await trx
          .insertInto('agent_ratings')
          .values({
            id,
            tenant_id: tenantId,
            agent_profile_id: found.profileId,
            rating: input.rating,
            comment: input.comment,
            reviewer_label: 'Importer on a delivered case',
            shipment_id: caseId,
            rater_user_id: importerUserId,
            is_sample: false,
          })
          .execute();
      } catch (error) {
        if (error instanceof Error && error.message.includes('agent_ratings_shipment_uidx')) {
          throw ApiError.conflict('This case has already been rated');
        }
        throw error;
      }
      await this.audit.recordInTransaction(trx, {
        tenantId,
        actorUserId: importerUserId,
        action: 'agent.rated',
        entityType: 'shipment',
        entityId: caseId,
        metadata: { rating: input.rating },
      });
    });
    return this.caseRating(tenantId, importerUserId, caseId);
  }

  private async ratableCase(
    trx: Parameters<Parameters<DatabaseService['withTenant']>[1]>[0],
    importerUserId: string,
    caseId: string,
  ): Promise<{ stage: string; profileId: string; agencyName: string | null }> {
    const shipment = await trx
      .selectFrom('shipments')
      .select(['stage', 'assigned_agent_id'])
      .where('id', '=', caseId)
      .where('importer_user_id', '=', importerUserId)
      .where('is_active', '=', true)
      .executeTakeFirst();
    if (!shipment) throw ApiError.notFound('Case not found');
    if (!shipment.assigned_agent_id) {
      throw ApiError.conflict('This case has no appointed agent to rate');
    }
    const profile = await trx
      .selectFrom('agent_profiles')
      .select(['id', 'agency_name'])
      .where('user_id', '=', shipment.assigned_agent_id)
      .executeTakeFirst();
    if (!profile) throw ApiError.conflict('The appointed agent has no directory profile to rate');
    return { stage: shipment.stage, profileId: profile.id, agencyName: profile.agency_name };
  }

  /**
   * Consented transfer into the agency tenant. The database function performs
   * all validation and writes its own dual-tenant audit rows in the same
   * transaction, so there is no partial state on a failed appointment.
   */
  async appoint(
    tenantId: string,
    actorUserId: string,
    input: AppointAgentInput,
  ): Promise<AppointmentResult> {
    try {
      const agencyTenantId = await this.db.withTenantAsUser(tenantId, actorUserId, async (trx) => {
        const { rows } = await sql<{ appoint_agent: string }>`
          select appoint_agent(
            ${uuidv7()}::uuid,
            ${uuidv7()}::uuid,
            ${uuidv7()}::uuid,
            ${input.caseId}::uuid,
            ${input.agentUserId}::uuid,
            ${input.consentText}
          ) as appoint_agent
        `.execute(trx);
        const result = rows[0];
        if (!result) throw new Error('appointment did not return a tenant');
        return result.appoint_agent;
      });
      return { agencyTenantId, mustReauthenticate: true };
    } catch (error) {
      throw toAppointmentError(error);
    }
  }
}

function toAppointmentError(error: unknown): ApiError {
  const message = error instanceof Error ? error.message : '';
  if (message.includes('case not found')) {
    return ApiError.notFound('Case not found');
  }
  if (message.includes('only the importer')) {
    return ApiError.forbidden('Only the importer on this case may appoint an agent');
  }
  if (message.includes('already has an assigned agent')) {
    return ApiError.conflict('This case already has an assigned agent');
  }
  return ApiError.validation('Appointment could not be completed', [
    { field: 'appointment', issue: message || 'validation failed' },
  ]);
}
