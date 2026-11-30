import { describe, expect, it } from 'vitest';
import {
  agentCoverIndex,
  cropForAgent,
  cropForRole,
  cropForStage,
} from './photoStory';

describe('photo story', () => {
  it('maps every shipment status to a crop', () => {
    const stages = [
      'docs_received',
      'submitted',
      'duty_assessed',
      'duty_paid',
      'released',
      'in_transit',
      'delivered',
      'on_hold',
    ];
    for (const stage of stages) {
      const crop = cropForStage(stage as never);
      expect(crop.scene).toBeTruthy();
      expect(crop.crop).toBeTruthy();
      expect(crop.aspect).toBeTruthy();
    }
  });

  it('maps roles to crops', () => {
    expect(cropForRole('agent').scene).toBe('4-documents');
    expect(cropForRole('driver').scene).toBe('5-checkin');
    expect(cropForRole(undefined).scene).toBe('2-dashboard');
  });

  it('is deterministic for agent covers', () => {
    const a = cropForAgent('agent-123');
    const b = cropForAgent('agent-123');
    expect(a).toEqual(b);
    expect(agentCoverIndex('agent-123', 4)).toBe(agentCoverIndex('agent-123', 4));
  });
});
