import { describe, expect, it } from 'vitest';
import { entryPointFor, goodsSummary, recordedValue } from './case-copy';

describe('case display copy', () => {
  it('reads the recorded customs entry point from goods or vehicle details', () => {
    expect(entryPointFor({ goods: { portOfEntry: 'Nakonde' } })).toBe('Nakonde');
    expect(entryPointFor({ vehicle: { portOfEntry: 'Kasumbalesa' } })).toBe('Kasumbalesa');
    expect(entryPointFor({ goods: { portOfEntry: '  ' } })).toBeNull();
    expect(entryPointFor({})).toBeNull();
  });

  it('uses sentence-style goods copy without internal prefixes', () => {
    expect(
      goodsSummary({ goods: { description: 'Maize flour', quantity: 40, unit: 'bags' } }),
    ).toBe('Maize flour, 40 bags');
    expect(goodsSummary({ goods: 'Maize', quantity: '40 bags' })).toBe('Maize, 40 bags');
  });

  it('formats only recorded money and never invents a value', () => {
    expect(recordedValue({ goods: { valueMinor: 32_000_000, currency: 'ZMW' } })).toContain(
      '320,000',
    );
    expect(recordedValue({ goods: 'Maize', quantity: '40 bags' })).toBe('Not recorded');
  });
});
