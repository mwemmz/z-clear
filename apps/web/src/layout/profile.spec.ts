import { describe, expect, it } from 'vitest';
import { displayNameFromEmail, initialsFromEmail } from './profile';

describe('sidebar profile helpers', () => {
  it('builds initials from the email local part', () => {
    expect(initialsFromEmail('ada.phiri@example.com')).toBe('AP');
    expect(initialsFromEmail('agent@sample.invalid')).toBe('AG');
    expect(initialsFromEmail(undefined)).toBe('?');
  });

  it('builds a display name from the email local part', () => {
    expect(displayNameFromEmail('ada.phiri@example.com')).toBe('Ada Phiri');
    expect(displayNameFromEmail('agent@sample.invalid')).toBe('Agent');
    expect(displayNameFromEmail('')).toBe('Your account');
  });
});
