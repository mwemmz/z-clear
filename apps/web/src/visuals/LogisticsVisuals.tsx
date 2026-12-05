import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from '@zclear/shared';
import { MapPin, NavigationArrow, Package, ShieldCheck, Truck } from '@phosphor-icons/react';
import { OpenStreetMapRoute } from './OpenStreetMapRoute';
import { roadCorridorForPlaces } from './road-corridors';

export type VisualTone = 'primary' | 'success' | 'warning' | 'info';

/**
 * 3D isometric kraft shipping parcel render.
 */
export function IsometricParcel({ className = '' }: { className?: string }) {
  return (
    <img
      src="/visuals/parcel-3d.jpg"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={`vis-img vis-parcel ${className}`.trim()}
    />
  );
}

/**
 * 3D isometric terracotta-orange & white cargo truck loaded with parcels.
 */
export function IsometricDeliveryTruck({ className = '' }: { className?: string }) {
  return (
    <img
      src="/visuals/delivery-truck-3d.jpg"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={`vis-img vis-delivery-truck ${className}`.trim()}
    />
  );
}

/**
 * 3D isometric customs clearance folder with invoice sheets & terracotta seal.
 */
export function IsometricDocsFolder({ className = '' }: { className?: string }) {
  return (
    <img
      src="/visuals/customs-docs-3d.jpg"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={`vis-img vis-docs-folder ${className}`.trim()}
    />
  );
}

/**
 * Clean side-profile fleet vehicle render for case cards and fleet grids.
 */
export function VehicleThumb({
  kind = 'semi',
  className = '',
}: {
  kind?: 'semi' | 'van';
  className?: string;
}) {
  return (
    <img
      src={kind === 'van' ? '/visuals/vehicle-van.jpg' : '/visuals/vehicle-semi.jpg'}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={`vis-img vis-vehicle-thumb ${className}`.trim()}
    />
  );
}

export interface TrailerCompartment {
  label: string;
  metric: string;
  done?: boolean;
  active?: boolean;
}

/** Inset shipment summary with an interactive load and clearance breakdown. */
export function TruckHeroVisual({
  reference,
  stage,
  compartments,
  progressPct,
}: {
  reference: string;
  stage: ShipmentStatus;
  compartments: TrailerCompartment[];
  progressPct: number;
}) {
  return (
    <div className="truck-hero" data-testid="truck-hero">
      <div className="truck-hero__stage">
        <div className="truck-hero__trailer">
          <div className="truck-hero__trailer-bar">
            <span className="truck-hero__ref">{reference}</span>
            <span className="truck-hero__pct">{progressPct}% of recorded stages</span>
          </div>
          <div
            className="truck-hero__fill"
            style={{ width: `${Math.max(8, Math.min(100, progressPct))}%` }}
            aria-hidden="true"
          />
          <div className="truck-hero__compartments">
            {compartments.map((item) => (
              <div
                key={item.label}
                className={`truck-hero__slot${item.active ? ' truck-hero__slot--active' : ''}${item.done ? ' truck-hero__slot--done' : ''}`}
              >
                <span className="truck-hero__slot-label">{item.label}</span>
                <strong className="truck-hero__slot-metric">{item.metric}</strong>
              </div>
            ))}
          </div>
          <div className="truck-hero__axles">
            <span className="truck-hero__status-tag">{SHIPMENT_STATUS_LABELS[stage]}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * OpenStreetMap corridor map with the manually recorded route places.
 */
export function CorridorMapCard({
  origin = 'Chirundu / Border',
  entryPoint,
  destination = 'Lusaka ICD',
  stage,
  etaLabel = 'Approximate OSM road corridor · recorded entry point · no live GPS',
  darkSheet = false,
  simulateMovement = false,
}: {
  origin?: string;
  entryPoint?: string | null;
  destination?: string;
  stage: ShipmentStatus;
  etaLabel?: string;
  darkSheet?: boolean;
  simulateMovement?: boolean;
}) {
  const routeStart = entryPoint?.trim() || origin;
  const routeStartLabel = entryPoint?.trim() ? `Entry · ${entryPoint.trim()}` : origin;
  const hasRoadCorridor = roadCorridorForPlaces(routeStart, destination) !== null;
  const canSimulateMovement = simulateMovement && hasRoadCorridor;
  const footerLabel = canSimulateMovement
    ? 'Demo only · simulated entry-to-destination route · not live GPS'
    : hasRoadCorridor
      ? etaLabel
      : 'No road route configured for this corridor · no live GPS';

  return (
    <div
      className={`corridor-map${darkSheet ? ' corridor-map--dark' : ''}`}
      data-testid="corridor-map"
    >
      <div className="corridor-map__canvas">
        <OpenStreetMapRoute
          origin={routeStart}
          destination={destination}
          simulateMovement={canSimulateMovement}
        />
        <div className="corridor-map__badges">
          <span className="corridor-map__chip">
            <NavigationArrow size={16} aria-hidden="true" />
            {routeStartLabel} → {destination}
          </span>
          <span className="corridor-map__chip corridor-map__chip--accent">
            <MapPin size={16} aria-hidden="true" />
            {SHIPMENT_STATUS_LABELS[stage]}
          </span>
        </div>
      </div>
      <div className="corridor-map__footer">
        <span>{footerLabel}</span>
      </div>
    </div>
  );
}

/** Solid cargo summary card used in place of a photographic preview. */
export function CargoBayPreview({
  title = 'Cargo bay & container',
  caption = 'Curated visual record',
}: {
  stage?: ShipmentStatus;
  title?: string;
  caption?: string;
}) {
  return (
    <div className="cargo-bay-card" data-testid="cargo-bay-preview">
      <div className="cargo-bay-card__media">
        <div className="cargo-bay-card__overlay">
          <span className="cargo-bay-card__pill">
            <Package size={16} aria-hidden="true" />
            {title}
          </span>
          <span className="cargo-bay-card__caption">{caption}</span>
        </div>
      </div>
    </div>
  );
}

export function QuickActionVisual({ kind }: { kind: 'new' | 'track' | 'docs' | 'fleet' }) {
  if (kind === 'new') return <IsometricDeliveryTruck className="quick-vis" />;
  if (kind === 'docs') return <IsometricDocsFolder className="quick-vis" />;
  if (kind === 'fleet') return <VehicleThumb kind="semi" className="quick-vis" />;
  return <IsometricParcel className="quick-vis" />;
}

const STAGE_ORDER: ShipmentStatus[] = [
  'docs_received',
  'submitted',
  'duty_assessed',
  'duty_paid',
  'released',
  'in_transit',
  'delivered',
];

export function trailerMetricsForStage(stage: ShipmentStatus): {
  progressPct: number;
  compartments: TrailerCompartment[];
} {
  const idx = STAGE_ORDER.indexOf(stage);
  const effectiveIdx = idx === -1 ? 1 : idx;
  const progressPct = Math.round(((effectiveIdx + 1) / STAGE_ORDER.length) * 100);
  const slots: Array<{ label: string; minIdx: number; metricDone: string; metricPending: string }> =
    [
      { label: 'Documents', minIdx: 0, metricDone: 'Verified', metricPending: 'Pending' },
      { label: 'Declaration', minIdx: 1, metricDone: 'Submitted', metricPending: 'Waiting' },
      { label: 'Duty', minIdx: 3, metricDone: 'Paid', metricPending: 'Due' },
      { label: 'Release', minIdx: 4, metricDone: 'Cleared', metricPending: 'Hold' },
      { label: 'Transit', minIdx: 5, metricDone: 'Moving', metricPending: 'Yard' },
    ];
  return {
    progressPct: stage === 'on_hold' ? 35 : progressPct,
    compartments: slots.map((s) => ({
      label: s.label,
      metric: effectiveIdx >= s.minIdx && stage !== 'on_hold' ? s.metricDone : s.metricPending,
      done: effectiveIdx > s.minIdx && stage !== 'on_hold',
      active: effectiveIdx === s.minIdx || (stage === 'on_hold' && s.minIdx === 1),
    })),
  };
}

export { ShieldCheck, Truck };
