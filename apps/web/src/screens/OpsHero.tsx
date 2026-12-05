import { CaretDown } from '@phosphor-icons/react';
import { useState } from 'react';
import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from '@zclear/shared';

export interface OpsShipment {
  id: string;
  reference: string;
  clientName: string;
  stage: ShipmentStatus;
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
 * Agent operations hero: the vehicle render is the centrepiece, with the case
 * facts floating over the trailer and a collapsible shipments list. Every figure
 * here is an agency-entered record; duty is never calculated on this screen.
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
  const stageLabel = SHIPMENT_STATUS_LABELS[current.stage];

  return (
    <section className="ohero" data-testid="ops-hero" aria-label="Selected case">
      <div className="ohero__tags">
        <span className="ohero__tag ohero__tag--now">
          ● {stageLabel} · {current.reference}
        </span>
        <span className="ohero__tag ohero__tag--ghost">Manual record · not a ZRA feed</span>
      </div>
      <img className="ohero__truck" src="/visuals/ops-truck.jpg" alt="" aria-hidden="true" />
      <div className="ohero__float">
        <div className="ohero__card">
          <small>Declared value</small>
          <b>{declaredValue}</b>
          <span className="ohero__mini ohero__mini--warm">agency-entered</span>
        </div>
        <div className="ohero__card">
          <small>Goods</small>
          <b className="ohero__card-text">{goods}</b>
          <span className="ohero__mini ohero__mini--green">sample record</span>
        </div>
        <div className="ohero__card">
          <small>Duty</small>
          <b className="ohero__card-text">Not calculated</b>
          <span className="ohero__mini ohero__mini--warm">needs verification</span>
        </div>
      </div>
      <div className={`ohero__ships${open ? '' : ' ohero__ships--collapsed'}`}>
        <h4>
          <span className="ohero__ships-label">
            Shipments<em>{shipments.length}</em>
          </span>
          <button
            type="button"
            className="ohero__toggle"
            aria-expanded={open}
            aria-label={open ? 'Hide shipments list' : 'Show shipments list'}
            onClick={() => setOpen((value) => !value)}
          >
            <CaretDown size={16} weight="bold" aria-hidden="true" />
          </button>
        </h4>
        {open ? (
          <ul className="ohero__list">
            {shipments.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="ohero__row"
                  aria-current={item.id === current.id ? 'true' : undefined}
                  onClick={() => onSelectCase(item.id)}
                >
                  <span>
                    <span className="ohero__row-ref">{item.reference}</span>
                    <span className="ohero__row-co">{item.clientName}</span>
                  </span>
                  <span className="ohero__row-st">{SHIPMENT_STATUS_LABELS[item.stage]}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <p className="ohero__updated">Last recorded {updatedLabel}</p>
    </section>
  );
}
