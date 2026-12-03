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

  it('labels compartment progress as recorded by the agency', () => {
    const { compartments } = trailerMetricsForStage('docs_received');
    expect(compartments.map((item) => item.label)).toEqual([
      'Docs received',
      'Submitted to customs',
      'Duty paid',
      'Released',
      'In transit',
    ]);
    expect(compartments.map((item) => item.metric)).toEqual([
      'Recorded',
      'Waiting',
      'Waiting',
      'Waiting',
      'Waiting',
    ]);
  });

  it('renders the hero semi-truck with recorded-stage labels and corridor map', () => {
    const { compartments, progressPct, stageNumber, stageTotal } =
      trailerMetricsForStage('in_transit');
    render(
      <div>
        <TruckHeroVisual
          reference="ZC-2026-001"
          stage="in_transit"
          compartments={compartments}
          progressPct={progressPct}
          stageNumber={stageNumber}
          stageTotal={stageTotal}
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
    expect(screen.getByTestId('truck-hero')).toHaveTextContent(
      `Stage ${stageNumber} of ${stageTotal} (recorded by agency)`,
    );
    expect(screen.getByTestId('truck-hero')).toHaveTextContent('Manual record, not a ZRA feed');
    expect(screen.getByTestId('corridor-map')).toHaveTextContent('Chirundu → Lusaka ICD');
    expect(screen.getByTestId('corridor-map')).toHaveTextContent('Illustrative route');
  });
});
