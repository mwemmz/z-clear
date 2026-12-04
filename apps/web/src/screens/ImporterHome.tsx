import { Cards, House, Plus, UserCircle, UsersThree } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from '@zclear/shared';
import { Button, StageTrack, StatePanel, StatusPill, type StateVariant } from '../ui';
import { Frame } from '../photo/Frame';
import { cropForStage } from '../config/photoStory';
import {
  CargoBayPreview,
  CorridorMapCard,
  IsometricDeliveryTruck,
  IsometricParcel,
  TruckHeroVisual,
  VehicleThumb,
  trailerMetricsForStage,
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
  updatedLabel?: string;
  actionText: string;
  recentCases: RecentCase[];
  onOpenCase: () => void;
  onSelectCase: (id: string) => void;
  onNewCase: () => void;
  onAgents: () => void;
  onProfile: () => void;
  onFeaturePhone?: () => void;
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
  updatedLabel,
  actionText,
  recentCases,
  onOpenCase,
  onSelectCase,
  onNewCase,
  onAgents,
  onProfile,
  onFeaturePhone,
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

  const trailer = trailerMetricsForStage(stage);

  const cockpit = (
    <article className="current-case home__current">
      <div className="current-case__header">
        <div>
          <span className="eyebrow">Current case</span>
          <span className="current-case__id">{reference}</span>
        </div>
        <StatusPill
          tone={stage === 'on_hold' ? 'warning' : stage === 'delivered' ? 'success' : 'info'}
        >
          {SHIPMENT_STATUS_LABELS[stage]}
        </StatusPill>
      </div>
      <p className="current-case__client">{clientName}</p>
      <StageTrack stage={stage} updatedLabel={updatedLabel} showStageLabel={false} />
      <div className="current-case__footer">
        <span className="provenance">Manual agency record · ASYCUDA World</span>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <Button variant="primary" onClick={onOpenCase}>
            Open case
          </Button>
          {onFeaturePhone ? (
            <Button variant="secondary" onClick={onFeaturePhone}>
              Feature phone (USSD)
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );

  return (
    <section
      className={hideNavigation ? 'home home--no-nav' : 'home'}
      data-testid="importer-home"
      aria-label="Importer home"
    >
      <Frame
        photo={cropForStage(stage)}
        stageVariant="medium"
        className="page-frame"
        cockpit={cockpit}
      >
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

        <TruckHeroVisual
          reference={`Trailer - ${reference}`}
          stage={stage}
          compartments={trailer.compartments}
          progressPct={trailer.progressPct}
          stageNumber={trailer.stageNumber}
          stageTotal={trailer.stageTotal}
        />

        <div className="home__greeting" style={{ marginTop: 'var(--space-4)' }}>
          <div>
            <h2>Your case today</h2>
            <p>One case file. Your agency records each stage; there is no live ZRA status feed.</p>
          </div>
        </div>

        <section className="action-strip home__action" aria-label="Action needed">
          <span className="action-strip__label">Next action</span>
          <div className="action-strip__text">
            <strong>Action needed</strong>
            <span>{actionText}</span>
          </div>
          <p className="provenance">Check the case file before acting. No live ZRA feed.</p>
        </section>

        <div className="visual-bento" style={{ marginTop: 'var(--space-4)' }}>
          <CorridorMapCard stage={stage} darkSheet />
          <CargoBayPreview stage={stage} title="Corridor record" caption={clientName} />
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
      </Frame>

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
