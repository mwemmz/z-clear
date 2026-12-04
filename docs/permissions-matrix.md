# Permission matrix

Source of truth: `ROLE_PERMISSIONS` in
`apps/api/src/modules/policy/permissions.ts`. A CI test
(`apps/api/src/config/permissions-matrix.spec.ts`) fails if this table drifts
from that constant. `✓` = granted by the role; `—` = denied.

Every non-public endpoint declares at least one permission via
`@RequirePermissions(...)`. `AccessGuard` denies routes with no declaration,
and `apps/api/test/policy.e2e.spec.ts` fails the build if one appears. Service
code applies a second, narrower scope for `client_viewer` and `driver`; a `✓`
here never means access to another tenant's or another importer's row.

## Roles

| Role | Meaning |
|---|---|
| `agency_owner` | Owns the tenant and its users, settings, billing and reviews. |
| `agent_staff` | Day-to-day agency work; reads the tenant but cannot change users or tenant settings. |
| `client_viewer` | Importer; sees only their own cases, documents, quotes, invoices, reviews and outcomes. |
| `platform_admin` | **Tenant-scoped in this implementation**, not cross-tenant. Cross-tenant administration is a separate, audited path that has not been built. |
| `driver` | Narrow role: sees only shipments assigned to them and records a manual check-in. |

## Matrix

| Permission | agency_owner | agent_staff | client_viewer | platform_admin | driver |
|---|---|---|---|---|---|
| `tenant:read` | ✓ | ✓ | — | ✓ | — |
| `tenant:update` | ✓ | — | — | ✓ | — |
| `user:read` | ✓ | ✓ | — | ✓ | — |
| `user:create` | ✓ | — | — | ✓ | — |
| `user:update` | ✓ | — | — | ✓ | — |
| `user:delete` | ✓ | — | — | ✓ | — |
| `shipment:read` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `shipment:create` | ✓ | ✓ | — | ✓ | — |
| `shipment:update` | ✓ | ✓ | — | ✓ | — |
| `shipment:stage` | ✓ | ✓ | — | ✓ | — |
| `shipment:checkin` | — | — | — | — | ✓ |
| `case:create` | — | — | ✓ | — | — |
| `case:read` | — | — | ✓ | — | — |
| `agent_directory:read` | — | — | ✓ | — | — |
| `case:appoint` | — | — | ✓ | — | — |
| `agent_profile:manage` | ✓ | ✓ | — | ✓ | — |
| `document:read` | ✓ | ✓ | ✓ | ✓ | — |
| `document:write` | ✓ | ✓ | — | ✓ | — |
| `guidance:read` | ✓ | ✓ | ✓ | ✓ | — |
| `guidance:write` | ✓ | ✓ | — | ✓ | — |
| `file:read` | ✓ | ✓ | ✓ | ✓ | — |
| `file:create` | ✓ | ✓ | — | ✓ | — |
| `quote:read` | ✓ | ✓ | ✓ | ✓ | — |
| `quote:write` | ✓ | ✓ | — | ✓ | — |
| `invoice:read` | ✓ | ✓ | ✓ | ✓ | — |
| `invoice:write` | ✓ | ✓ | — | ✓ | — |
| `payment:record` | ✓ | ✓ | — | ✓ | — |
| `export:create` | ✓ | ✓ | — | ✓ | — |
| `review:read` | ✓ | ✓ | ✓ | ✓ | — |
| `review:send` | ✓ | ✓ | — | ✓ | — |
| `review:query` | ✓ | ✓ | ✓ | ✓ | — |
| `review:approve` | ✓ | ✓ | ✓ | ✓ | — |
| `compliance:read` | ✓ | ✓ | ✓ | ✓ | — |
| `notification:read` | ✓ | ✓ | ✓ | ✓ | — |
| `notification:send` | ✓ | ✓ | — | ✓ | — |
| `points:read` | ✓ | ✓ | ✓ | ✓ | — |
| `referral:read` | ✓ | ✓ | ✓ | ✓ | — |
| `self:read` | ✓ | ✓ | ✓ | ✓ | ✓ |

## Decisions worth repeating

- The `/agents` screen is importer-only. `platform_admin` and agency roles are
  redirected home rather than calling `/agent-profiles`, which they are denied;
  a redirect beats a guaranteed `403` in the console.
- Importers can **query and approve** a review for their own assigned shipment,
  but never send or revise it. `POST /reviews/:id/approve` requires
  `review:approve`; `ReviewsService.approve` then scopes a `client_viewer` to the
  shipment where `importer_user_id` is their user, returns `404` for anyone
  else's case, approves only the current revision, rejects a stale baseline with
  `409` and refuses a revision with a blocking draft finding. Agency staff and
  admins keep tenant-wide approval. The actor recorded in `approved_by` and in
  the append-only audit row is the caller.
- `review:query` and `review:approve` are the only review writes an importer
  holds. Sending and revising stay with the agency, which owns the reviewed
  record.
- `points:read` and `referral:read` expose **inert** structures. No earning
  values, redemption, expiry or rewards are configured, and drivers have no
  loyalty surface.
- `driver` has no `notification:read`, no billing, no documents and no export
  permission. Manual check-in writes one event; it does not move a stage.
- `notification:send` is limited to agency owner, staff and tenant-scoped
  platform admin. It can only append a skipped `sms_mock` outcome for the
  assigned importer; it never calls an SMS provider.
- Published agent-directory reads use a narrow `SECURITY DEFINER` function and
  deliberately cross tenants. It exposes no email, phone or TPIN.
