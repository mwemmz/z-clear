import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from '@zclear/shared';

export function isAgencyWorkspace(role: string | undefined): boolean {
  return role === 'agent_staff' || role === 'agency_owner';
}

export function usesPortLinkLayout(role: string | undefined, pathname: string): boolean {
  return (
    isAgencyWorkspace(role) &&
    (pathname === '/' || /^\/cases\/[^/]+(?:\/[^/]+)?\/?$/.test(pathname))
  );
}
export type PortLinkBadgeTone = 'review' | 'positive' | 'warning' | 'neutral';

export function caseBadge(
  stage: ShipmentStatus,
  needsReview = false,
): { label: string; tone: PortLinkBadgeTone } {
  if (stage === 'on_hold') return { label: SHIPMENT_STATUS_LABELS[stage], tone: 'warning' };
  if (needsReview) return { label: 'Review next', tone: 'review' };
  const positive = stage === 'in_transit' || stage === 'released' || stage === 'delivered';
  return { label: SHIPMENT_STATUS_LABELS[stage], tone: positive ? 'positive' : 'neutral' };
}
