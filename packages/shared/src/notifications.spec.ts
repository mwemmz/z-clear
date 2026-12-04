import { describe, expect, it } from 'vitest';
import { composeStageSms, SMS_CHARACTER_LIMIT } from './notifications';

describe('composeStageSms', () => {
  it('creates a short manual status update with explicit provenance', () => {
    const message = composeStageSms('ZCLR-2041', 'in_transit');
    expect(message).toContain('ZCLR-2041');
    expect(message).toContain('Manual agency record; no live ZRA feed.');
    expect(message.length).toBeLessThanOrEqual(SMS_CHARACTER_LIMIT);
  });

  it('keeps long case references within the SMS length limit', () => {
    const message = composeStageSms('X'.repeat(500), 'on_hold');
    expect(message.length).toBeLessThanOrEqual(SMS_CHARACTER_LIMIT);
    expect(message).toContain('...: On hold.');
  });
});
