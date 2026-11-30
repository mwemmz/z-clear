import { describe, expect, it } from 'vitest';
import { actorLabel, formatDateTime, relativeTimeFor } from './presentation';

describe('presentation helpers', () => {
  it('formats timestamps as a full human date and 24-hour time', () => {
    const timestamp = new Date(2026, 10, 28, 14, 51, 0).toISOString();
    expect(formatDateTime(timestamp)).toBe('28 Nov 2026, 14:51');
    expect(formatDateTime('not-a-date')).toBeUndefined();
    expect(formatDateTime(undefined)).toBeUndefined();
  });

  it('shows relative freshness without treating clock skew as the future', () => {
    const ago = (minutes: number): string => new Date(Date.now() - minutes * 60_000).toISOString();
    expect(relativeTimeFor(ago(45))).toBe('45 minutes ago');
    expect(relativeTimeFor(ago(60 * 26))).toBe('26 hours ago');
    expect(relativeTimeFor(ago(60 * 24 * 4))).toBe('4 days ago');
    expect(relativeTimeFor(new Date(Date.now() + 10 * 60_000).toISOString())).toBe('just now');
  });

  it('names timeline actors by role instead of leaking id fragments', () => {
    expect(actorLabel(null)).toBe('System');
    expect(actorLabel('u1', { currentUserId: 'u1' })).toBe('You');
    expect(actorLabel('agent-1', { assignedAgentId: 'agent-1' })).toBe('Clearing agent');
    expect(actorLabel('driver-1', { driverUserId: 'driver-1' })).toBe('Driver');
    expect(actorLabel('00000000-0000-4000-8000-000000000012')).toBe('Case worker');
  });
});
