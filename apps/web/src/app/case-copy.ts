import type { ShipmentStatus } from '@zclear/shared';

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
    return typeof quantity === 'string' ? `goods: ${goods}, ${quantity}` : `goods: ${goods}`;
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
