import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from './shipment-stage';

export const SMS_CHARACTER_LIMIT = 160;

export function composeStageSms(reference: string, stage: ShipmentStatus): string {
  const prefix = 'Portlink case ';
  const suffix = `: ${SHIPMENT_STATUS_LABELS[stage]}. Manual agency record; no live ZRA feed.`;
  const maxReferenceLength = SMS_CHARACTER_LIMIT - prefix.length - suffix.length;
  const shortReference =
    reference.length <= maxReferenceLength
      ? reference
      : `${reference.slice(0, Math.max(0, maxReferenceLength - 3))}...`;
  return `${prefix}${shortReference}${suffix}`;
}
