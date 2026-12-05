import { CaretDown } from '@phosphor-icons/react';
import { useState } from 'react';
import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from '@zclear/shared';

export interface OpsShipment {
  id: string;
  reference: string;
  clientName: string;
  stage: ShipmentStatus;
}

type LoadFilter = 'active' | 'hold' | 'delivered';

const FILTERS: ReadonlyArray<{ id: LoadFilter; label: string }> = [
  { id: 'active', label: 'Active' },
  { id: 'hold', label: 'On hold' },
  { id: 'delivered', label: 'Delivered' },
];

function matches(item: OpsShipment, id: LoadFilter): boolean {
  if (id === 'hold') return item.stage === 'on_hold';
  if (id === 'delivered') return item.stage === 'delivered';
  return item.stage !== 'on_hold' && item.stage !== 'delivered';
}

interface Props {
  current: OpsShipment;
  declaredValue: string;
  goods: string;
  updatedLabel: string;
  shipments: ReadonlyArray<OpsShipment>;
  onSelectCase: (id: string) => void;
}

/**
 * Agent operations hero, ported 1:1 from design/mockups/portlink-ops-themes.html.
 * The vehicle render is the centrepiece with the case facts floating over the
 * trailer. Every figure is an agency-entered record; duty is never calculated here.
 */
export function OpsHero({
  current,
  declaredValue,
  goods,
  updatedLabel,
  shipments,
  onSelectCase,
}: Props) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<LoadFilter>('active');
  const visible = shipments.filter((item) => matches(item, filter));
  const stageLabel = SHIPMENT_STATUS_LABELS[current.stage];

  return (
    <>
      <section className="ob-hero" data-testid="ops-hero" aria-label="Selected case">
        <div className="ob-hero__tags">
          <span className="ob-htag ob-htag--now">
            ● {stageLabel} · {current.reference}
          </span>
          <span className="ob-htag ob-htag--ghost">Manual record · not a ZRA feed</span>
          <span className="ob-hero__updated">Last recorded {updatedLabel}</span>
        </div>
        <img className="ob-truck" src="/visuals/ops-truck.jpg" alt="" aria-hidden="true" />
        <div className="ob-float">
          <div className="ob-fc">
            <small>Declared value</small>
            <b>{declaredValue}</b>
            <span className="ob-mini ob-mini--o">agency-entered</span>
          </div>
          <div className="ob-fc">
            <small>Goods</small>
            <b className="ob-fc__text">{goods}</b>
            <span className="ob-mini ob-mini--g">sample record</span>
          </div>
          <div className="ob-fc">
            <small>Duty payable</small>
            <b className="ob-fc__text">Not calculated</b>
            <span className="ob-mini ob-mini--o">needs verification</span>
          </div>
        </div>
        <div className={`ob-ships${open ? '' : ' ob-ships--collapsed'}`}>
          <h4>
            <span className="ob-ships__lab">
              Shipments<em>{shipments.length}</em>
            </span>
            <button
              type="button"
              className="ob-ships__x"
              aria-expanded={open}
              aria-label={open ? 'Hide shipments list' : 'Show shipments list'}
              onClick={() => setOpen((value) => !value)}
            >
              <CaretDown size={16} weight="bold" aria-hidden="true" />
            </button>
          </h4>
          {open ? (
            <ul className="ob-ships__list">
              {visible.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`ob-srow${item.id === current.id ? ' ob-srow--on' : ''}`}
                    aria-current={item.id === current.id ? 'true' : undefined}
                    onClick={() => onSelectCase(item.id)}
                  >
                    <span>
                      <span className="ob-srow__nm">{item.reference}</span>
                      <span className="ob-srow__co">{item.clientName}</span>
                    </span>
                    <span className="ob-srow__st">{SHIPMENT_STATUS_LABELS[item.stage]}</span>
                  </button>
                </li>
              ))}
              {visible.length === 0 ? (
                <li className="ob-srow__empty">No loads in this view</li>
              ) : null}
            </ul>
          ) : null}
        </div>
      </section>

      <div className="ob-chips">
        <div className="ob-seg" role="group" aria-label="Filter loads">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={filter === item.id ? 'ob-seg__on' : undefined}
              aria-pressed={filter === item.id}
              onClick={() => {
                setFilter(item.id);
                setOpen(true);
              }}
            >
              {item.label} <em>{shipments.filter((ship) => matches(ship, item.id)).length}</em>
            </button>
          ))}
        </div>
        <div className="ob-seg" role="group" aria-label="Scope">
          <button
            type="button"
            className={open ? undefined : 'ob-seg__on'}
            aria-pressed={!open}
            onClick={() => setOpen(false)}
          >
            This case
          </button>
          <button
            type="button"
            className={open ? 'ob-seg__on' : undefined}
            aria-pressed={open}
            onClick={() => setOpen(true)}
          >
            All loads
          </button>
        </div>
      </div>
    </>
  );
}

interface BoardProps {
  current: OpsShipment & {
    origin: string | null;
    destination: string | null;
    createdAt: string;
  };
  declaredValue: string;
  goods: string;
  stageProgress: { label: string; pct: number };
  openedLabel: string;
  entryPoint: string;
  onOpenDocuments: () => void;
}

/** Stat tiles and the four-panel row. Figures not recorded stay "Not calculated". */
export function OpsBoard({
  current,
  declaredValue,
  goods,
  stageProgress,
  openedLabel,
  entryPoint,
  onOpenDocuments,
}: BoardProps) {
  const origin = current.origin ?? 'Origin not recorded';
  const destination = current.destination ?? 'Destination not recorded';
  const tiles: ReadonlyArray<[string, string, string, string, 'o' | 'g' | 'k']> = [
    ['Declared value', declaredValue, 'customs value, agency-entered', 'entered', 'o'],
    ['Duty payable', 'Not calculated', 'tariff not confirmed', 'unverified', 'k'],
    ['Import VAT', 'Not calculated', 'needs verification', 'unverified', 'k'],
    ['Advance tax', 'Not calculated', 'depends on a valid TCC', 'unverified', 'k'],
    ['Documents', 'Case file', 'open the Documents tab', 'records', 'g'],
  ];

  return (
    <>
      <div className="ob-tiles" aria-label="Recorded figures for the selected case">
        {tiles.map(([label, value, note, tag, tone]) => (
          <div className="ob-tile" data-testid="home-tile" key={label}>
            <div className="ob-tile__top">
              <small>{label}</small>
              <span className={`ob-tg ob-tg--${tone}`}>{tag}</span>
            </div>
            <b className={value.length > 12 ? 'ob-tile__small' : undefined}>{value}</b>
            <div className="ob-tile__u">{note}</div>
          </div>
        ))}
      </div>

      <div className="ob-grid">
        <section className="ob-panel" aria-label="Route">
          <div className="ob-ph">
            <b>Route</b>
            <span className="ob-t">Illustrative</span>
          </div>
          <div className="ob-map">
            <svg viewBox="0 0 440 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <rect width="440" height="160" fill="#F2EADF" />
              <g stroke="#E4D6C4" strokeWidth="2">
                <path d="M0 50H440" />
                <path d="M0 110H440" />
                <path d="M120 0V160" />
                <path d="M300 0V160" />
              </g>
              <path
                d="M40 130 C130 120 150 60 230 62 S370 50 410 30"
                fill="none"
                stroke="#E0C7AC"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M40 130 C130 120 150 60 230 62"
                fill="none"
                stroke="#2A2521"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M230 62 S370 50 410 30"
                fill="none"
                stroke="#E2612B"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="2 11"
              />
              <circle cx="40" cy="130" r="7" fill="#2A2521" stroke="#fff" strokeWidth="3" />
              <circle cx="230" cy="62" r="9" fill="#E2612B" stroke="#fff" strokeWidth="4" />
              <g transform="translate(410,30)">
                <circle r="13" fill="#2E7D5B" opacity=".2" />
                <circle r="7" fill="#2E7D5B" stroke="#fff" strokeWidth="3" />
              </g>
            </svg>
          </div>
          <div className="ob-foot">
            <b>
              {origin} → {destination}
            </b>
            Entry via {entryPoint} · manual record, no live GPS
          </div>
        </section>

        <section className="ob-panel" aria-label="Case details">
          <div className="ob-ph">
            <b>Case details</b>
          </div>
          <div className="ob-kv">
            <div className="ob-kv__r">
              <span>Case ID</span>
              <b>{current.reference}</b>
            </div>
            <div className="ob-kv__r">
              <span>Client</span>
              <b>{current.clientName}</b>
            </div>
            <div className="ob-kv__r">
              <span>Commodity</span>
              <b>{goods}</b>
            </div>
            <div className="ob-kv__r">
              <span>Stage</span>
              <b>{SHIPMENT_STATUS_LABELS[current.stage]}</b>
            </div>
            <div className="ob-kv__r">
              <span>Opened</span>
              <b>{openedLabel}</b>
            </div>
          </div>
        </section>

        <section className="ob-panel" aria-label="Clearance readiness">
          <div className="ob-ph">
            <b>Clearance readiness</b>
            <span className="ob-t ob-t--g">recorded</span>
          </div>
          <div className="ob-ready">
            <div className="ob-bar" aria-hidden="true">
              <i style={{ width: `${stageProgress.pct}%` }} />
            </div>
            <div className="ob-ready__lbl">
              <span>Stage progress</span>
              <span>{stageProgress.label}</span>
            </div>
            <p className="ob-ready__note">
              Valid tax clearance certificate (TCC)? Needs verification before dispatch. Recorded by
              your agency; not a customs status.
            </p>
          </div>
        </section>

        <section className="ob-panel" aria-label="Cargo photos">
          <div className="ob-ph">
            <b>Cargo photos</b>
            <span className="ob-t">Illustrative</span>
          </div>
          <div className="ob-docimg">
            <img src="/visuals/ops-docs.jpg" alt="" loading="lazy" />
            <span className="ob-docimg__lab">Illustrative image · sample · not a live feed</span>
          </div>
          <div className="ob-foot">
            <button type="button" className="ob-link" onClick={onOpenDocuments}>
              Open case documents
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
