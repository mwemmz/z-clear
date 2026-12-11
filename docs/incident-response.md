# Incident response runbook

Short on purpose: read it once now, then use it under pressure.

## Roles

- **Incident lead:** the first person to notice. Declares the incident, keeps the timeline.
- **Fixer:** whoever knows the affected code.
- **Communicator:** talks to customers and, where personal data is involved, the regulator.

## First hour

1. **Declare** in a private channel. Start a timeline in UTC: what, when, who.
2. **Contain** (do not delete anything yet):
   - Revoke access: set `is_active=false` on suspect users; revoke refresh tokens
     (`update refresh_tokens set revoked_at=now() where user_id=...`).
   - Rotate `AUTH_JWT_SECRET` in Render (all access tokens die within minutes; users sign in again).
   - Rotate database, S3 and notification credentials if exposure is possible.
   - Block abusive IPs or paths at the edge (Cloudflare/Render) if present.
3. **Preserve evidence:** export Render logs, copy `audit_logs` rows for the window, note the deployed commit (`/api/v1/health` shows `version`).
4. **Assess:** which tenants and which data? Look for `auth.login_failed` bursts,
   `auth.refresh_reuse_detected`, document downloads and exports in `audit_logs`.

## Recover

- Deploy a fixed build (revert to the last good commit if faster).
- Restore data from the Neon point-in-time backup if tampered; test restore on a branch first.
- Force password resets for affected users.
- Re-run `pnpm verify` and the negative security tests before closing.

## Notify

- Customers (tenants) affected: what happened, what data, what we did, what they should do.
- **Zambia Data Protection Act:** if personal data was affected, notify the Data
  Protection Commissioner within 24 hours of becoming aware, and affected people as
  soon as practicable. Confirm exact duties with a lawyer.
- Providers (Render, Neon, storage, SMS/email) if their credentials were involved.

## After

Blameless write-up within a week: timeline, root cause, what detected it, what
should have, the fix for the class of bug, a new test, and an update to `SECURITY.md`.

## Contacts (fill in; keep a copy outside this repo)

Render support, Neon support, domain registrar, storage provider, legal adviser,
Data Protection Commissioner's office.
