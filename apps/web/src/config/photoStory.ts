import { type ShipmentStatus } from '@zclear/shared';
import type { CropAspect } from '../plates/crops';
import type { PlateScene, ViewportClass } from '../plates/plates';

export interface PhotoStoryEntry {
  scene: PlateScene;
  crop: string;
  aspect: CropAspect;
  viewportClass?: ViewportClass;
}

const STAGE_CROPS: Record<ShipmentStatus, PhotoStoryEntry> = {
  docs_received: { scene: '4-documents', crop: 'desk', aspect: '4:3' },
  submitted: { scene: '2-dashboard', crop: 'queue', aspect: '16:9' },
  duty_assessed: { scene: '3-route', crop: 'yard', aspect: '16:9' },
  duty_paid: { scene: '5-checkin', crop: 'dusk-trucks', aspect: '16:9' },
  released: { scene: '3-route', crop: 'yard', aspect: '16:9' },
  in_transit: { scene: '3-route', crop: 'corridor', aspect: '3:2', viewportClass: 'mobile' },
  delivered: { scene: '7-success', crop: 'open-road', aspect: '16:9' },
  on_hold: { scene: '2-dashboard', crop: 'queue', aspect: '16:9' },
};

export function cropForStage(stage: ShipmentStatus): PhotoStoryEntry {
  return STAGE_CROPS[stage] ?? STAGE_CROPS.docs_received;
}

const ROLE_CROPS: Record<string, PhotoStoryEntry> = {
  client_viewer: { scene: '2-dashboard', crop: 'queue', aspect: '16:9' },
  agent: { scene: '4-documents', crop: 'desk', aspect: '4:3' },
  driver: { scene: '5-checkin', crop: 'dusk-trucks', aspect: '16:9' },
  platform_admin: { scene: '2-dashboard', crop: 'queue', aspect: '16:9' },
};

export function cropForRole(role: string | undefined): PhotoStoryEntry {
  const entry = role ? ROLE_CROPS[role] : undefined;
  return entry ?? ROLE_CROPS.client_viewer!;
}

/** Deterministic hash so the same agent always gets the same cover. */
export function agentCoverIndex(agentId: string, count: number): number {
  let hash = 0;
  for (let i = 0; i < agentId.length; i += 1) {
    hash = (hash * 31 + agentId.charCodeAt(i)) >>> 0;
  }
  return count === 0 ? 0 : hash % count;
}

const AGENT_COVER_CROPS: PhotoStoryEntry[] = [
  { scene: '3-route', crop: 'yard', aspect: '16:9' },
  { scene: '4-documents', crop: 'desk', aspect: '4:3' },
  { scene: '5-checkin', crop: 'dusk-trucks', aspect: '16:9' },
  { scene: '2-dashboard', crop: 'queue', aspect: '16:9' },
];

export function cropForAgent(agentId: string): PhotoStoryEntry {
  return (
    AGENT_COVER_CROPS[agentCoverIndex(agentId, AGENT_COVER_CROPS.length)] ?? AGENT_COVER_CROPS[0]!
  );
}
