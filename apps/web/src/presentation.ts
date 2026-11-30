/**
 * Display-only helpers. They never infer customs facts: timestamps are shown
 * in a fixed human format, actor ids become role labels, and anything unknown
 * stays explicitly unrecorded.
 */

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

function dateOf(value?: string): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** e.g. `28 Nov 2026, 14:51` in the viewer's local time. */
export function formatDateTime(value?: string): string | undefined {
  const date = dateOf(value);
  if (!date) return undefined;
  const parts = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('day')} ${part('month')} ${part('year')}, ${part('hour')}:${part('minute')}`;
}

/** Relative freshness, clamped so clock skew never becomes a future claim. */
export function relativeTimeFor(value?: string): string | undefined {
  const date = dateOf(value);
  if (!date) return undefined;
  const minutes = Math.min(0, Math.round((date.getTime() - Date.now()) / MINUTE_MS));
  const elapsed = Math.abs(minutes) * MINUTE_MS;
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (elapsed < MINUTE_MS) return 'just now';
  if (elapsed < HOUR_MS) return formatter.format(minutes, 'minute');
  if (elapsed < 2 * DAY_MS) return formatter.format(Math.round(minutes / 60), 'hour');
  if (elapsed < 30 * DAY_MS) return formatter.format(-Math.round(elapsed / DAY_MS), 'day');
  if (elapsed < 365 * DAY_MS)
    return formatter.format(-Math.round(elapsed / (30 * DAY_MS)), 'month');
  return formatter.format(-Math.round(elapsed / (365 * DAY_MS)), 'year');
}

export interface ActorContext {
  currentUserId?: string | null;
  assignedAgentId?: string | null;
  driverUserId?: string | null;
}

/** A timeline actor is a person or role, never a leaked UUID fragment. */
export function actorLabel(
  actorUserId: string | null | undefined,
  context: ActorContext = {},
): string {
  if (!actorUserId) return 'System';
  if (actorUserId === context.currentUserId) return 'You';
  if (context.assignedAgentId && actorUserId === context.assignedAgentId) return 'Clearing agent';
  if (context.driverUserId && actorUserId === context.driverUserId) return 'Driver';
  return 'Case worker';
}
