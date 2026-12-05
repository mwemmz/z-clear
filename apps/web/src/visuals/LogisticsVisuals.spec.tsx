import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  CorridorMapCard,
  CargoBayPreview,
  IsometricDeliveryTruck,
  IsometricDocsFolder,
  IsometricParcel,
  TruckHeroVisual,
  VehicleThumb,
  trailerMetricsForStage,
} from './LogisticsVisuals';
import { coordinatesForPlace, roadCorridorForPlaces } from './road-corridors';

describe('LogisticsVisuals', () => {
  it('resolves known corridor place aliases and leaves unknown places unmapped', () => {
    expect(coordinatesForPlace(' LUSAKA ICD ')).toEqual(coordinatesForPlace('Lusaka'));
    expect(coordinatesForPlace('Chirundu / Border')).not.toBeNull();
    expect(coordinatesForPlace('Walvis Bay')).not.toBeNull();
    expect(coordinatesForPlace('Harare')).not.toBeNull();
    expect(coordinatesForPlace('Livingstone')).not.toBeNull();
    expect(coordinatesForPlace('Nakonde')).not.toBeNull();
    expect(coordinatesForPlace('Solwezi')).not.toBeNull();
    expect(coordinatesForPlace('Private depot')).toBeNull();
  });

  it('uses stored road geometry between border posts and Zambian destinations', () => {
    const corridor = roadCorridorForPlaces('Kasumbalesa Border Post', 'Kitwe');

    expect(corridor).not.toBeNull();
    expect(corridor?.length).toBeGreaterThan(2);
    expect(corridor?.[0]).toEqual([-12.202636, 27.796268]);
    expect(corridor?.at(-1)).toEqual([-12.802832, 28.213409]);
    expect(roadCorridorForPlaces('Private depot', 'Lusaka')).toBeNull();
  });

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
        <CargoBayPreview title="Active corridor" caption="Manual shipment record" />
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
      `${progressPct}% of recorded stages`,
    );
    expect(screen.getByTestId('truck-hero').querySelector('img')).toBeNull();
    expect(screen.getByTestId('cargo-bay-preview')).toHaveTextContent('Manual shipment record');
    expect(screen.getByTestId('cargo-bay-preview').querySelector('img')).toBeNull();
    expect(screen.getByTestId('corridor-map')).toHaveTextContent('Chirundu → Lusaka ICD');
    expect(
      screen.getByRole('region', { name: 'OpenStreetMap map: Chirundu to Lusaka ICD' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('corridor-map')).not.toHaveTextContent('Demo only');
  });

  it('clearly labels simulated map movement as demo-only and not live GPS', () => {
    render(
      <CorridorMapCard
        origin="Dar es Salaam"
        entryPoint="Nakonde"
        destination="Lusaka"
        stage="in_transit"
        simulateMovement
      />,
    );

    expect(screen.getByTestId('corridor-map')).toHaveTextContent(
      'Demo only · simulated entry-to-destination route · not live GPS',
    );
    expect(screen.getByTestId('corridor-map')).toHaveTextContent('Entry · Nakonde → Lusaka');
    expect(screen.getByTestId('corridor-map').querySelector('.osm-route')).toHaveAttribute(
      'data-simulated',
      'true',
    );
  });
});
