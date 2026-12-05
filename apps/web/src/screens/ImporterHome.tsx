import { Cards, House, Plus, UserCircle, UsersThree } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { SHIPMENT_STATUSES, SHIPMENT_STATUS_LABELS, type ShipmentStatus } from '@zclear/shared';
import { Button, StageTrack, StatePanel, StatusPill, type StateVariant } from '../ui';
import {
  CorridorMapCard,
  IsometricDeliveryTruck,
  IsometricParcel,
  VehicleThumb,
} from '../visuals/LogisticsVisuals';

export interface RecentCase {
  id: string;
  reference: string;
  stage: ShipmentStatus;
}

export type ImporterView = 'home' | 'agents' | 'profile';

interface Props {
  reference: string;
  clientName: string;
  stage: ShipmentStatus;
  origin?: string;
  entryPoint?: string | null;
  destination?: string;
  simulateMovement?: boolean;
  updatedLabel?: string;
  actionText: string;
  /** Optional one-line goods summary for the client card. */
  goodsLine?: string;
  recentCases: RecentCase[];
  onOpenCase: () => void;
  onSelectCase: (id: string) => void;
  onNewCase: () => void;
  onAgents: () => void;
  onProfile: () => void;
  view?: ImporterView;
  onHome?: () => void;
  /** The app shell supplies navigation; standalone gallery previews keep it. */
  hideNavigation?: boolean;
  state?: StateVariant;
  children?: ReactNode;
}

/** Importer console: visual-first Frame stage, 3D quick actions, and live trailer breakdown. */
export function ImporterHome({
  reference,
  clientName,
  stage,
  origin = 'Chirundu / Border',
  entryPoint,
  destination = 'Lusaka ICD',
  simulateMovement = false,
  updatedLabel,
  actionText,
  goodsLine,
  recentCases,
  onOpenCase,
  onSelectCase,
  onNewCase,
  onAgents,
  onProfile,
  view = 'home',
  onHome,
  hideNavigation = false,
  state,
  children,
}: Props) {
  if (state) {
    return (
      <section
        className={hideNavigation ? 'home home--no-nav' : 'home'}
        data-testid="importer-home"
        aria-label="Importer home"
      >
        <StatePanel variant={state} />
      </section>
    );
  }

  const pipeline: readonly ShipmentStatus[] = SHIPMENT_STATUSES.filter(
    (item) => item !== 'on_hold',
  );
  const stageNumber = pipeline.indexOf(stage) + 1;
  const stageTag =
    stage === 'on_hold'
      ? 'On hold · recorded by agency'
      : `Stage ${stageNumber} of ${pipeline.length} · recorded by agency`;

  return (
    <section
      className={hideNavigation ? 'home home--no-nav' : 'home'}
      data-testid="importer-home"
      aria-label="Importer home"
    >
      <div className="ihome">
        <header className="home__greeting ihome__head">
          <h2>Your case today</h2>
          <p>One case file. Your agency records each stage; there is no live ZRA status feed.</p>
        </header>

        <article className="ihero current-case home__current">
          <img className="ihero__truck" src="/visuals/home-truck.jpg" alt="" aria-hidden="true" />
          <div className="ihero__tags">
            <span className="ihero__pill ihero__pill--live">{stageTag}</span>
            <span className="ihero__pill ihero__pill--sun">Manual record · not a ZRA feed</span>
          </div>
          <div className="current-case__header ihero__head">
            <div>
              <span className="eyebrow">Current case</span>
              <h3 className="ihero__title">
                <span className="current-case__id">{reference}</span>
              </h3>
            </div>
            <StatusPill
              tone={stage === 'on_hold' ? 'warning' : stage === 'delivered' ? 'success' : 'info'}
            >
              {SHIPMENT_STATUS_LABELS[stage]}
            </StatusPill>
          </div>
          <p className="current-case__client ihero__sub">
            {origin} → {destination} · {clientName}
          </p>
          <div className="ihero__pipe">
            <b className="ihero__pipe-title">Clearance progress</b>
            <StageTrack
              stage={stage}
              updatedLabel={updatedLabel}
              showStageLabel={false}
              mobileCarousel
            />
          </div>
          <div className="current-case__footer ihero__foot">
            <span className="provenance">Manual agency record · ASYCUDA World</span>
            <Button variant="primary" onClick={onOpenCase}>
              Open case
            </Button>
          </div>
        </article>

        <div className="ihome__grid">
          <CorridorMapCard
            origin={origin}
            entryPoint={entryPoint}
            destination={destination}
            stage={stage}
            darkSheet
            simulateMovement={simulateMovement}
          />
          <div className="ihome__side">
            <section className="action-strip home__action" aria-label="Action needed">
              <span className="action-strip__label">Next action</span>
              <div className="action-strip__text">
                <strong>Action needed</strong>
                <span>{actionText}</span>
              </div>
              <p className="provenance">Check the case file before acting. No live ZRA feed.</p>
            </section>
            <section className="card ihome__note" aria-label="Points and referrals">
              <span className="eyebrow">Points &amp; referrals</span>
              <strong>Referral records</strong>
              <p>Structure only. No earning rate, reward or referral claim is configured.</p>
              <span className="ihero__pill ihero__pill--note">Needs verification</span>
            </section>
          </div>
        </div>

        <div className="ihome__row">
          <section className="icargo" aria-label="Case client">
            <img className="icargo__art" src="/visuals/home-cargo.jpg" alt="" aria-hidden="true" />
            <div className="icargo__in">
              <span className="eyebrow">Corridor record</span>
              <h3>{clientName}</h3>
              <small>{goodsLine ?? '1 case file'}</small>
            </div>
          </section>
          <div className="quick-vis-grid">
            <button type="button" className="quick-vis-card" onClick={onNewCase}>
              <span>
                <strong className="quick-vis-card__title">New case</strong>
                <span className="quick-vis-card__sub">Start clearance file</span>
              </span>
              <IsometricDeliveryTruck className="quick-vis" />
            </button>
            <button type="button" className="quick-vis-card" onClick={onOpenCase}>
              <span>
                <strong className="quick-vis-card__title">Track case</strong>
                <span className="quick-vis-card__sub">Stages &amp; documents</span>
              </span>
              <IsometricParcel className="quick-vis" />
            </button>
          </div>
          <section className="card ihome__note ihome__phone" aria-label="Feature phone">
            <span className="eyebrow">Feature phone</span>
            <strong>USSD &amp; SMS ready</strong>
            <p>
              Every case works on a basic phone. Importers get stage updates by SMS — interface
              only, nothing is sent yet.
            </p>
          </section>
        </div>

        {children}

        <div className="home__recent" style={{ marginTop: 'var(--space-5)' }}>
          <h2
            id="recent-cases-heading"
            style={{ marginBottom: 'var(--space-3)', fontSize: 'var(--text-title)' }}
          >
            Recent cases
          </h2>
          {recentCases.length === 0 ? (
            <p className="empty">No older cases yet. Your new case will appear here.</p>
          ) : (
            <div className="visual-case-grid">
              {recentCases.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="visual-case-card"
                  onClick={() => onSelectCase(item.id)}
                >
                  <div className="visual-case-card__top">
                    <span className="visual-case-card__ref">{item.reference}</span>
                    <span className="recent-cases__meta">{SHIPMENT_STATUS_LABELS[item.stage]}</span>
                  </div>
                  <div className="visual-case-card__vehicle">
                    <VehicleThumb
                      kind={
                        item.stage === 'delivered' || item.stage === 'in_transit' ? 'van' : 'semi'
                      }
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {!hideNavigation && (
        <nav className="bottom-nav" aria-label="Importer navigation">
          <button
            type="button"
            className="bottom-nav__item"
            aria-current={view === 'home' ? 'page' : undefined}
            onClick={onHome}
          >
            <House size={24} weight={view === 'home' ? 'fill' : undefined} aria-hidden="true" />
            Home
          </button>
          <button type="button" className="bottom-nav__item" onClick={onOpenCase}>
            <Cards size={24} aria-hidden="true" />
            Cases
          </button>
          <Button variant="nav-new" className="bottom-nav__item--new" onClick={onNewCase}>
            <Plus size={24} weight="bold" aria-hidden="true" />
            <span className="sr-only">New case</span>
          </Button>
          <button
            type="button"
            className="bottom-nav__item"
            aria-current={view === 'agents' ? 'page' : undefined}
            onClick={onAgents}
          >
            <UsersThree size={24} aria-hidden="true" />
            Agents
          </button>
          <button
            type="button"
            className="bottom-nav__item"
            aria-current={view === 'profile' ? 'page' : undefined}
            onClick={onProfile}
          >
            <UserCircle size={24} aria-hidden="true" />
            Profile
          </button>
        </nav>
      )}
    </section>
  );
}
