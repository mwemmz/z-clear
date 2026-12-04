import { describe, expect, it } from 'vitest';
import {
  DEMO_BUDGET_SECONDS,
  DEMO_LENS_LABELS,
  DEMO_STEPS,
  DEMO_TOTAL_SECONDS,
  formatStepBudget,
} from './demoSteps';

describe('guided demo steps', () => {
  it('is an ordered nine-step run with a spoken line and a screen for every step', () => {
    expect(DEMO_STEPS).toHaveLength(9);
    const ids = new Set(DEMO_STEPS.map((step) => step.id));
    expect(ids.size).toBe(9);
    for (const step of DEMO_STEPS) {
      expect(step.title.trim().length).toBeGreaterThan(0);
      expect(step.onScreen.trim().length).toBeGreaterThan(0);
      expect(step.narration.trim().length).toBeGreaterThan(40);
      expect(step.seconds).toBeGreaterThan(0);
      expect(DEMO_LENS_LABELS[step.lens]).toBeTruthy();
    }
  });

  it('keeps the full run under the 4:30 screen-time limit', () => {
    expect(DEMO_TOTAL_SECONDS).toBeLessThanOrEqual(DEMO_BUDGET_SECONDS);
    expect(DEMO_BUDGET_SECONDS).toBe(270);
  });

  it('never claims a live customs connection in the spoken lines', () => {
    for (const step of DEMO_STEPS) {
      expect(step.narration).not.toMatch(/real[- ]time/i);
      expect(step.narration).not.toMatch(/integrated with/i);
      expect(step.narration).not.toMatch(/live (?:zra|asycuda|zamtel)/i);
    }
  });

  it('formats a step budget as minutes and seconds', () => {
    expect(formatStepBudget(15)).toBe('0:15');
    expect(formatStepBudget(250)).toBe('4:10');
  });
});
