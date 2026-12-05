import { Injectable } from '@nestjs/common';
import { ApiError } from '../../common/errors/api-error';
import { uuidv7 } from '../../common/ids';
import type { Role } from '../../common/roles';
import { DatabaseService } from '../../database/database.service';
import { AuditService } from '../audit/audit.service';
import type { RequestMeta } from '../auth/auth.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import type {
  CaseMessageView,
  CaseThreadView,
  MessageAuthor,
  PostMessageInput,
} from './messages.dto';

const MAX_MESSAGES = 200;
const NO_AGENT_REASON = 'Messages open once an agent is appointed to this case.';

function authorOf(role: string): MessageAuthor {
  if (role === 'client_viewer') return 'importer';
  if (role === 'platform_admin') return 'operations';
  return 'agency';
}

/**
 * One thread per case, readable by everyone who can see the case: the importer
 * who owns it, and agency roles and admins in the tenant. Messages are append
 * only and plain text. There is no push, SMS or email delivery: people see new
 * messages when they open the case.
 */
@Injectable()
export class MessagesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  async thread(user: AuthenticatedUser, caseId: string): Promise<CaseThreadView> {
    return this.db.withTenant(user.tenantId, async (trx) => {
      const found = await this.visibleCase(trx, user, caseId);
      const rows = await trx
        .selectFrom('case_messages')
        .select(['id', 'author_user_id', 'author_role', 'body', 'created_at'])
        .where('shipment_id', '=', caseId)
        .orderBy('created_at', 'desc')
        .limit(MAX_MESSAGES)
        .execute();
      const messages: CaseMessageView[] = rows.reverse().map((row) => ({
        id: row.id,
        author: authorOf(row.author_role),
        mine: row.author_user_id === user.userId,
        body: row.body,
        createdAt: new Date(row.created_at as unknown as string).toISOString(),
      }));
      const blocked = this.postBlock(user.role, found.assignedAgentId);
      return { messages, canPost: blocked === null, reason: blocked };
    });
  }

  async post(
    user: AuthenticatedUser,
    caseId: string,
    input: PostMessageInput,
    meta: RequestMeta,
  ): Promise<CaseThreadView> {
    await this.db.withTenant(user.tenantId, async (trx) => {
      const found = await this.visibleCase(trx, user, caseId);
      const blocked = this.postBlock(user.role, found.assignedAgentId);
      if (blocked) throw ApiError.conflict(blocked);
      const id = uuidv7();
      await trx
        .insertInto('case_messages')
        .values({
          id,
          tenant_id: user.tenantId,
          shipment_id: caseId,
          author_user_id: user.userId,
          author_role: user.role as Exclude<Role, 'driver'>,
          body: input.body,
        })
        .execute();
      // The audit row records that a message was posted, never its text.
      await this.audit.recordInTransaction(trx, {
        tenantId: user.tenantId,
        actorUserId: user.userId,
        action: 'case.message_posted',
        entityType: 'shipment',
        entityId: caseId,
        metadata: { messageId: id, length: input.body.length },
        ip: meta.ip ?? null,
        userAgent: meta.userAgent ?? null,
      });
    });
    return this.thread(user, caseId);
  }

  /** Importers may post only once an agent is appointed; staff may always post. */
  private postBlock(role: Role, assignedAgentId: string | null): string | null {
    if (role === 'client_viewer' && !assignedAgentId) return NO_AGENT_REASON;
    return null;
  }

  private async visibleCase(
    trx: Parameters<Parameters<DatabaseService['withTenant']>[1]>[0],
    user: AuthenticatedUser,
    caseId: string,
  ): Promise<{ assignedAgentId: string | null }> {
    let query = trx
      .selectFrom('shipments')
      .select(['assigned_agent_id'])
      .where('id', '=', caseId)
      .where('is_active', '=', true);
    // Importers see only their own cases; the tenant filter comes from RLS.
    if (user.role === 'client_viewer') {
      query = query.where('importer_user_id', '=', user.userId);
    }
    const found = await query.executeTakeFirst();
    if (!found) throw ApiError.notFound('Case not found');
    return { assignedAgentId: found.assigned_agent_id };
  }
}
