import { describe, expect, it } from 'vitest';
import { assertVatReadyToIssue, type BillingConfig } from './billing.pricing';

const taxableLine = { isTaxable: true };
const nonTaxableLine = { isTaxable: false };

function config(overrides: Partial<BillingConfig> = {}): BillingConfig {
  return {
    vatRateBp: 0,
    vatVerificationStatus: 'NEEDS_VERIFICATION',
    vatRateSourceCitation: null,
    hasVatRate: false,
    ...overrides,
  };
}

describe('VAT issuance guard', () => {
  it('rejects taxable invoices when the rate is unset or unverified', () => {
    expect(() => assertVatReadyToIssue(config(), [taxableLine])).toThrow(
      'Cannot issue an invoice until the VAT rate has a verified source citation',
    );
    expect(() =>
      assertVatReadyToIssue(
        config({
          vatRateBp: 1600,
          hasVatRate: true,
        }),
        [taxableLine],
      ),
    ).toThrow('Cannot issue an invoice until the VAT rate has a verified source citation');
  });

  it('allows taxable invoices only with a verified rate and citation', () => {
    expect(() =>
      assertVatReadyToIssue(
        config({
          vatRateBp: 1600,
          vatVerificationStatus: 'VERIFIED',
          vatRateSourceCitation: 'verified-source-citation',
          hasVatRate: true,
        }),
        [taxableLine],
      ),
    ).not.toThrow();
  });

  it('does not require a VAT rate for invoices without taxable lines', () => {
    expect(() => assertVatReadyToIssue(config(), [nonTaxableLine])).not.toThrow();
  });
});
