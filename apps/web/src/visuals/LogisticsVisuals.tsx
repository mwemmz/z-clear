import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from '@zclear/shared';
import { MapPin, NavigationArrow, Package, ShieldCheck, Truck } from '@phosphor-icons/react';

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

/**
 * Hero side-profile semi-truck whose trailer is an interactive load and
 * recorded-stage breakdown. Nothing here is a ZRA status feed.
 */
export function TruckHeroVisual({
  reference,
  stage,
  compartments,
  progressPct,
  stageNumber,
  stageTotal,
}: {
  reference: string;
  stage: ShipmentStatus;
  compartments: TrailerCompartment[];
  progressPct: number;
  stageNumber: number;
  stageTotal: number;
}) {
  return (
    <div className="truck-hero" data-testid="truck-hero">
      <div className="truck-hero__stage">
        <img
          src="/visuals/truck-hero.jpg"
          alt=""
          aria-hidden="true"
          decoding="async"
          className="truck-hero__img"
        />

        {/* Interactive Trailer Cargo/Stage Grid overlaid on the trailer */}
        <div className="truck-hero__trailer">
          <div className="truck-hero__trailer-bar">
            <span className="truck-hero__ref">{reference}</span>
            <span className="truck-hero__pct">
              Stage {stageNumber} of {stageTotal} (recorded by agency)
            </span>
          </div>
          <div
            className="truck-hero__fill"
            role="progressbar"
            aria-label={`Recorded stage ${stageNumber} of ${stageTotal}`}
            aria-valuemin={1}
            aria-valuemax={stageTotal}
            aria-valuenow={stageNumber}
            style={{ width: `${Math.max(8, Math.min(100, progressPct))}%` }}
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
          <p className="truck-hero__note" role="note">
            Manual record, not a ZRA feed
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Minimalist vector-style corridor map card with curved route line and glowing terracotta pin.
 */
export function CorridorMapCard({
  origin = 'Chirundu / Border',
  destination = 'Lusaka ICD',
  stage,
  etaLabel = 'Manual record - no live GPS',
  darkSheet = false,
}: {
  origin?: string;
  destination?: string;
  stage: ShipmentStatus;
  etaLabel?: string;
  darkSheet?: boolean;
}) {
  return (
    <div
      className={`corridor-map${darkSheet ? ' corridor-map--dark' : ''}`}
      data-testid="corridor-map"
    >
      <div className="corridor-map__canvas" aria-hidden="true">
        <img
          src="/visuals/route-map.jpg"
          alt=""
          loading="lazy"
          decoding="async"
          className="corridor-map__bg"
        />
        <svg
          viewBox="0 0 360 160"
          fill="none"
          className="corridor-map__svg"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M54 118C98 118 110 74 156 74C202 74 218 42 276 42"
            stroke="#E65327"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="6 6"
          />
          <path
            d="M54 118C98 118 110 74 156 74C185 74 202 60 222 50"
            stroke="#1E293B"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="54" cy="118" r="10" fill="#1E293B" />
          <circle cx="54" cy="118" r="4" fill="#FFFFFF" />
          <circle cx="276" cy="42" r="16" fill="#E65327" opacity="0.24" />
          <circle cx="276" cy="42" r="8" fill="#E65327" />
          <circle cx="276" cy="42" r="3" fill="#FFFFFF" />
        </svg>
        <div className="corridor-map__badges">
          <span className="corridor-map__chip">
            <NavigationArrow size={16} aria-hidden="true" />
            {origin} → {destination}
          </span>
          <span className="corridor-map__chip corridor-map__chip--muted">Illustrative route</span>
          <span className="corridor-map__chip corridor-map__chip--accent">
            <MapPin size={16} aria-hidden="true" />
            {SHIPMENT_STATUS_LABELS[stage]}
          </span>
        </div>
      </div>
      <div className="corridor-map__footer">
        <span>{etaLabel}</span>
      </div>
    </div>
  );
}

/**
 * 3D cargo bay / container visual card (Logistica camera-reference style).
 */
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
        <img
          src="/visuals/cargo-bay.jpg"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="cargo-bay-card__img"
        />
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
  stageNumber: number;
  stageTotal: number;
  compartments: TrailerCompartment[];
} {
  const idx = STAGE_ORDER.indexOf(stage);
  const effectiveIdx = idx === -1 ? 1 : idx;
  const progressPct = Math.round(((effectiveIdx + 1) / STAGE_ORDER.length) * 100);
  const slots: Array<{ label: string; minIdx: number }> = [
    { label: 'Docs received', minIdx: 0 },
    { label: 'Submitted to customs', minIdx: 1 },
    { label: 'Duty paid', minIdx: 3 },
    { label: 'Released', minIdx: 4 },
    { label: 'In transit', minIdx: 5 },
  ];
  return {
    progressPct: stage === 'on_hold' ? 35 : progressPct,
    stageNumber: effectiveIdx + 1,
    stageTotal: STAGE_ORDER.length,
    compartments: slots.map((s) => ({
      label: s.label,
      metric: effectiveIdx >= s.minIdx && stage !== 'on_hold' ? 'Recorded' : 'Waiting',
      done: effectiveIdx > s.minIdx && stage !== 'on_hold',
      active: effectiveIdx === s.minIdx || (stage === 'on_hold' && s.minIdx === 1),
    })),
  };
}

export { ShieldCheck, Truck };
