import type { Transaction } from 'kysely';
import {
  priceLines,
  VAT_STANDARD_CODE,
  type PriceLineInput,
  type PriceTotals,
} from '@zclear/shared';
import { ApiError } from '../../common/errors/api-error';
import type { Database, VerificationStatus } from '../../database/database.types';
import type { LineInput } from './billing.dto';

export interface BillingConfig {
  vatRateBp: number;
  vatVerificationStatus: VerificationStatus;
  vatRateSourceCitation: string | null;
  hasVatRate: boolean;
}

/**
 * Reads the configured VAT rate. The active row applies only when its rate is
 * verified and carries a source citation; later rates can supersede it.
 */
export async function loadBillingConfig(trx: Transaction<Database>): Promise<BillingConfig> {
  const rate = await trx
    .selectFrom('tax_rates')
    .select(['rate_bp', 'verification_status', 'source_citation'])
    .where('code', '=', VAT_STANDARD_CODE)
    .where('effective_to', 'is', null)
    .executeTakeFirst();
  const sourceCitation = rate?.source_citation?.trim() || null;
  const isVerified = rate?.verification_status === 'VERIFIED' && sourceCitation !== null;
  return {
    vatRateBp: isVerified ? rate.rate_bp : 0,
    vatVerificationStatus: isVerified ? 'VERIFIED' : 'NEEDS_VERIFICATION',
    vatRateSourceCitation: isVerified ? sourceCitation : null,
    hasVatRate: isVerified,
  };
}

export function assertVatReadyToIssue(
  config: BillingConfig,
  lines: readonly Pick<PriceLineInput, 'isTaxable'>[],
): void {
  const hasTaxableLines = lines.some((line) => line.isTaxable);
  if (
    hasTaxableLines &&
    (!config.hasVatRate ||
      config.vatVerificationStatus !== 'VERIFIED' ||
      !config.vatRateSourceCitation?.trim())
  ) {
    throw ApiError.conflict(
      'Cannot issue an invoice until the VAT rate has a verified source citation',
    );
  }
}

/**
 * Validates each line's charge type against configuration, derives taxability
 * from it (never from client input — a client cannot mark a pass-through as
 * taxable, nor the reverse) and prices the set. Money stays in integer minor
 * units throughout.
 */
export async function priceValidatedLines(
  trx: Transaction<Database>,
  lines: readonly LineInput[],
  config: BillingConfig,
): Promise<PriceTotals> {
  const codes = [...new Set(lines.map((line) => line.chargeType))];
  const rows = await trx
    .selectFrom('charge_types')
    .select(['code', 'is_service_fee', 'is_selectable', 'is_active'])
    .where('code', 'in', codes)
    .execute();
  const byCode = new Map(rows.map((row) => [row.code, row]));

  const prepared: PriceLineInput[] = lines.map((line) => {
    const chargeType = byCode.get(line.chargeType);
    if (!chargeType || !chargeType.is_active) {
      throw ApiError.validation('Unknown charge type', [
        { field: 'chargeType', issue: `'${line.chargeType}' is not a configured charge type` },
      ]);
    }
    if (!chargeType.is_selectable) {
      throw ApiError.validation('That charge type is calculated automatically', [
        { field: 'chargeType', issue: `'${line.chargeType}' cannot be entered manually` },
      ]);
    }
    return {
      chargeType: line.chargeType,
      description: line.description,
      quantity: line.quantity,
      unitAmountMinor: line.unitAmountMinor,
      isTaxable: chargeType.is_service_fee,
    };
  });

  return priceLines(prepared, config.vatRateBp);
}
