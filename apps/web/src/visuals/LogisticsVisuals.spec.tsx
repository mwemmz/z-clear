import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  CorridorMapCard,
  IsometricDeliveryTruck,
  IsometricDocsFolder,
  IsometricParcel,
  TruckHeroVisual,
  VehicleThumb,
  trailerMetricsForStage,
} from './LogisticsVisuals';

describe('LogisticsVisuals', () => {
  it('computes progressive trailer metrics by shipment stage', () => {
    const early = trailerMetricsForStage('docs_received');
    const mid = trailerMetricsForStage('duty_paid');
    const done = trailerMetricsForStage('delivered');
    expect(early.progressPct).toBeLessThan(mid.progressPct);
    expect(mid.progressPct).toBeLessThan(done.progressPct);
    expect(done.progressPct).toBe(100);
    expect(done.compartments).toHaveLength(5);
  });

  it('renders the hero semi-truck with trailer compartments and corridor map', () => {
    const { compartments, progressPct } = trailerMetricsForStage('in_transit');
    render(
      <div>
        <TruckHeroVisual
          reference="ZC-2026-001"
          stage="in_transit"
          compartments={compartments}
          progressPct={progressPct}
        />
        <CorridorMapCard origin="Chirundu" destination="Lusaka ICD" stage="in_transit" darkSheet />
        <IsometricParcel />
        <IsometricDeliveryTruck />
        <IsometricDocsFolder />
        <VehicleThumb kind="semi" />
        <VehicleThumb kind="van" />
      </div>,
    );

    expect(screen.getByTestId('truck-hero')).toHaveTextContent('ZC-2026-001');
    expect(screen.getByTestId('truck-hero')).toHaveTextContent(`${progressPct}% cleared`);
    expect(screen.getByTestId('corridor-map')).toHaveTextContent('Chirundu → Lusaka ICD');
  });
});
