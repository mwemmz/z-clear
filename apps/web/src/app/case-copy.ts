import { CURRENCIES, formatMoney, type ShipmentStatus } from '@zclear/shared';

function objectRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function entryPointFor(consignment: Record<string, unknown>): string | null {
  const details = objectRecord(consignment.goods) ?? objectRecord(consignment.vehicle);
  const entryPoint = details?.portOfEntry;
  return typeof entryPoint === 'string' && entryPoint.trim() ? entryPoint.trim() : null;
}

/** Plain-language goods summary; never dumps the raw consignment JSON. */
export function goodsSummary(consignment: Record<string, unknown>): string {
  const value = (key: string): unknown => consignment[key];
  if (consignment.caseKind === 'vehicle') {
    const vehicle = value('vehicle');
    if (vehicle && typeof vehicle === 'object' && !Array.isArray(vehicle)) {
      const make = (vehicle as Record<string, unknown>).make;
      if (typeof make === 'string') return `Vehicle: ${make}`;
    }
    return 'Vehicle details recorded';
  }
  const goods = value('goods') ?? value('description');
  if (typeof goods === 'string') {
    const quantity = value('quantity');
    return typeof quantity === 'string' ? `${goods}, ${quantity}` : goods;
  }
  if (goods && typeof goods === 'object' && !Array.isArray(goods)) {
    const record = goods as Record<string, unknown>;
    const parts: string[] = [];
    if (typeof record.description === 'string') parts.push(record.description);
    if (typeof record.quantity !== 'undefined' && typeof record.unit === 'string') {
      parts.push(`${String(record.quantity)} ${record.unit}`);
    } else if (typeof record.quantity !== 'undefined') {
      parts.push(String(record.quantity));
    }
    if (typeof record.origin === 'string' && typeof record.portOfEntry === 'string') {
      parts.push(`${record.origin} → ${record.portOfEntry}`);
    }
    return parts.length > 0 ? parts.join(', ') : 'Goods details recorded';
  }
  return Object.keys(consignment).length === 0
    ? 'No goods summary recorded'
    : 'Goods details recorded';
}

/**
 * The importer's own recorded value, not a customs assessment. The data may be
 * the typed case schema or an older loose record, so read both defensively.
 */
export function recordedValue(consignment: Record<string, unknown>): string {
  const nested = (key: string): Record<string, unknown> | undefined => {
    const candidate = consignment[key];
    return candidate && typeof candidate === 'object' && !Array.isArray(candidate)
      ? (candidate as Record<string, unknown>)
      : undefined;
  };
  const source =
    nested('goods') ??
    nested('vehicle') ??
    (consignment.valueMinor !== undefined ? consignment : undefined);
  if (!source) return 'Not recorded';

  const amountMinor = source.valueMinor ?? source.purchasePriceMinor ?? consignment.valueMinor;
  const currency = source.currency ?? consignment.currency ?? 'ZMW';
  if (typeof amountMinor !== 'number' || !Number.isInteger(amountMinor) || amountMinor < 0) {
    return 'Not recorded';
  }
  if (typeof currency !== 'string') return 'Not recorded';
  if (CURRENCIES.includes(currency as (typeof CURRENCIES)[number])) {
    return formatMoney({ amountMinor, currency: currency as (typeof CURRENCIES)[number] });
  }
  return `${currency} ${new Intl.NumberFormat('en-ZM', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100)}`;
}

export const IMPORTER_STEPS = [
  'Create case',
  'Documents',
  'Appoint agent',
  'Review',
  'Approve',
  'Track',
] as const;

export function importerStepIndex(stage: ShipmentStatus, assignedAgentId: string | null): number {
  if (!assignedAgentId) return stage === 'docs_received' ? 2 : 1;
  if (stage === 'docs_received') return 1;
  if (stage === 'submitted') return 3;
  if (stage === 'duty_assessed' || stage === 'duty_paid') return 4;
  if (stage === 'on_hold') return 3;
  return 5;
}
