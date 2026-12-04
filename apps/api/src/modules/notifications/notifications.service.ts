import { Inject, Injectable } from '@nestjs/common';
import { composeStageSms, SMS_CHARACTER_LIMIT } from '@zclear/shared';
import { ApiError } from '../../common/errors/api-error';
import { uuidv7 } from '../../common/ids';
import { DatabaseService } from '../../database/database.service';
import { AuditService } from '../audit/audit.service';
import type { Role } from '../../common/roles';
import type { RequestMeta } from '../auth/auth.service';
import type { ListNotificationsQuery, NotificationView } from './notifications.dto';
import {
  NOTIFICATION_PROVIDER_TOKEN,
  type DeliveryResult,
  type NotificationProvider,
} from './notification.provider';

export type NotificationAudience = 'agency' | 'importer' | 'both';

export interface EmitNotificationInput {
  tenantId: string;
  shipmentId: string;
  eventType: string;
  entityType: string;
  entityId: string;
  subject: string;
  body: string;
  audience: NotificationAudience;
  meta: RequestMeta;
}

interface Recipient {
  userId: string;
  email: string;
  phone: string | null;
}

/**
 * Resolves recipients from tenant data, delegates delivery to the configured
 * provider, then appends the outcome to the outbox. Nothing is ever updated or
 * deleted, and no address is hardcoded.
 */
@Injectable()
export class NotificationsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    @Inject(NOTIFICATION_PROVIDER_TOKEN) private readonly provider: NotificationProvider,
  ) {}

  async emit(input: EmitNotificationInput): Promise<void> {
    const recipients = await this.recipients(input);

    const outcomes: Array<Recipient & DeliveryResult> = await Promise.all(
      recipients.map(async (recipient) => {
        // The SMS mock needs a phone number; never fall back to emailing it or
        // invent a number. A missing phone is recorded as a skipped outcome.
        if (this.provider.channel === 'sms_mock' && !recipient.phone) {
          return {
            ...recipient,
            status: 'skipped' as const,
            detail: 'SMS mock: no phone number on file',
          };
        }
        return {
          ...recipient,
          ...(await this.provider.send({
            to: this.provider.channel === 'sms_mock' ? recipient.phone! : recipient.email,
            subject: input.subject,
            body: input.body,
          })),
        };
      }),
    );

    await this.db.withTenant(input.tenantId, async (trx) => {
      for (const outcome of outcomes) {
        await trx
          .insertInto('notification_outbox')
          .values({
            id: uuidv7(),
            tenant_id: input.tenantId,
            event_type: input.eventType,
            entity_type: input.entityType,
            entity_id: input.entityId,
            recipient_user_id: outcome.userId,
            recipient_email: outcome.email,
            recipient_phone: this.provider.channel === 'sms_mock' ? outcome.phone : null,
            channel: this.provider.channel,
            subject: input.subject,
            body: input.body,
            status: outcome.status,
            detail: outcome.detail ?? null,
          })
          .execute();
      }

      const counts: Record<string, number> = {};
      for (const outcome of outcomes) {
        counts[outcome.status] = (counts[outcome.status] ?? 0) + 1;
      }
      await this.audit.recordInTransaction(trx, {
        tenantId: input.tenantId,
        action: 'notification.emitted',
        entityType: input.entityType,
        entityId: input.entityId,
        metadata: {
          eventType: input.eventType,
          channel: this.provider.channel,
          recipientCount: outcomes.length,
          counts,
        },
        ip: input.meta.ip,
        userAgent: input.meta.userAgent,
      });
    });
  }

  async queueStageSms(
    tenantId: string,
    actorUserId: string,
    shipmentId: string,
    meta: RequestMeta,
  ): Promise<NotificationView> {
    return this.db.withTenant(tenantId, async (trx) => {
      const shipment = await trx
        .selectFrom('shipments')
        .select(['id', 'reference', 'stage', 'importer_user_id'])
        .where('id', '=', shipmentId)
        .executeTakeFirst();
      if (!shipment) throw ApiError.notFound('Shipment not found');
      if (!shipment.importer_user_id) {
        throw ApiError.conflict('Assign an importer before creating a status message');
      }

      const importer = await trx
        .selectFrom('users')
        .select(['id', 'email', 'phone'])
        .where('id', '=', shipment.importer_user_id)
        .executeTakeFirst();
      if (!importer) throw ApiError.notFound('Assigned importer not found');

      const subject = `Portlink status update for ${shipment.reference}`;
      const body = composeStageSms(shipment.reference, shipment.stage);
      if (body.length > SMS_CHARACTER_LIMIT) {
        throw new Error('Stage SMS formatter exceeded its configured character limit');
      }
      const detail = importer.phone
        ? 'Simulated SMS via Zamtel shortcode. No live integration.'
        : 'No importer phone is on file; no SMS was sent.';
      const row = await trx
        .insertInto('notification_outbox')
        .values({
          id: uuidv7(),
          tenant_id: tenantId,
          event_type: 'shipment.stage_changed',
          entity_type: 'shipment',
          entity_id: shipment.id,
          recipient_user_id: importer.id,
          recipient_email: importer.email,
          recipient_phone: importer.phone,
          channel: 'sms_mock',
          subject,
          body,
          status: 'skipped',
          detail,
        })
        .returning([
          'id',
          'event_type',
          'entity_type',
          'entity_id',
          'channel',
          'status',
          'detail',
          'subject',
          'body',
          'created_at',
        ])
        .executeTakeFirstOrThrow();

      await this.audit.recordInTransaction(trx, {
        tenantId,
        actorUserId,
        action: 'notification.sms_mock_queued',
        entityType: 'shipment',
        entityId: shipment.id,
        metadata: {
          eventType: row.event_type,
          channel: row.channel,
          bodyLength: body.length,
          status: row.status,
        },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });

      return {
        id: row.id,
        eventType: row.event_type,
        entityType: row.entity_type,
        entityId: row.entity_id,
        channel: row.channel,
        status: row.status,
        detail: row.detail,
        subject: row.subject,
        body: row.body,
        createdAt: row.created_at.toISOString(),
      };
    });
  }

  /**
   * Newest-first outbox view. Importers only see outcomes addressed to them;
   * staff see every outcome in their tenant. Recipient addresses are never
   * selected, and the whole query runs in the tenant RLS context.
   */
  async list(
    tenantId: string,
    viewer: { role: Role; userId: string },
    query: ListNotificationsQuery,
  ): Promise<NotificationView[]> {
    return this.db.withTenant(tenantId, async (trx) => {
      let builder = trx
        .selectFrom('notification_outbox')
        .select([
          'id',
          'event_type',
          'entity_type',
          'entity_id',
          'channel',
          'status',
          'detail',
          'subject',
          'body',
          'created_at',
        ]);
      if (viewer.role === 'client_viewer') {
        builder = builder.where('recipient_user_id', '=', viewer.userId);
      }
      if (query.eventType) builder = builder.where('event_type', '=', query.eventType);
      if (query.status) builder = builder.where('status', '=', query.status);
      if (query.channel) builder = builder.where('channel', '=', query.channel);
      const rows = await builder
        .orderBy('created_at', 'desc')
        .limit(query.limit)
        .offset(query.offset)
        .execute();
      return rows.map((row) => ({
        id: row.id,
        eventType: row.event_type,
        entityType: row.entity_type,
        entityId: row.entity_id,
        channel: row.channel,
        status: row.status,
        detail: row.detail,
        subject: row.subject,
        body: row.body,
        createdAt: row.created_at.toISOString(),
      }));
    });
  }

  private async recipients(input: EmitNotificationInput): Promise<Recipient[]> {
    return this.db.withTenant(input.tenantId, async (trx) => {
      const found = new Map<string, Recipient>();

      if (input.audience === 'agency' || input.audience === 'both') {
        const agency = await trx
          .selectFrom('users')
          .select(['id', 'email', 'phone'])
          .where('role', 'in', ['agency_owner', 'agent_staff'])
          .execute();
        for (const user of agency) {
          found.set(user.id, { userId: user.id, email: user.email, phone: user.phone });
        }
      }

      if (input.audience === 'importer' || input.audience === 'both') {
        const shipment = await trx
          .selectFrom('shipments')
          .select('importer_user_id')
          .where('id', '=', input.shipmentId)
          .executeTakeFirst();
        if (shipment?.importer_user_id) {
          const importer = await trx
            .selectFrom('users')
            .select(['id', 'email', 'phone'])
            .where('id', '=', shipment.importer_user_id)
            .executeTakeFirst();
          if (importer) {
            found.set(importer.id, {
              userId: importer.id,
              email: importer.email,
              phone: importer.phone,
            });
          }
        }
      }

      return [...found.values()];
    });
  }
}
