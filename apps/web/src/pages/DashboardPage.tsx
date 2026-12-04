import { SHIPMENT_STATUSES, SHIPMENT_STATUS_LABELS, type ShipmentStatus } from '@zclear/shared';
import { useNavigate } from 'react-router-dom';
import { entryPointFor, goodsSummary, importerStepIndex } from '../app/case-copy';
import { roleLabel, useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { formatDateTime, relativeTimeFor } from '../presentation';
import { DriverCheckIn } from '../DriverCheckIn';
import { RoleHome } from '../RoleHome';
import { ImporterHome } from '../screens';
import { Button, ImporterProgress, StatePanel } from '../ui';
import {
  CargoBayPreview,
  CorridorMapCard,
  TruckHeroVisual,
  trailerMetricsForStage,
} from '../visuals/LogisticsVisuals';

interface PlatformAdminOverviewProps {
  shipments: ReadonlyArray<{ stage: ShipmentStatus }>;
  onOpenCases: () => void;
  onOpenStatus: () => void;
}

function PlatformAdminOverview({
  shipments,
  onOpenCases,
  onOpenStatus,
}: PlatformAdminOverviewProps) {
  const total = shipments.length;
  const counts = new Map<ShipmentStatus, number>(
    SHIPMENT_STATUSES.map((stage) => [stage, 0] as const),
  );
  for (const shipment of shipments) {
    counts.set(shipment.stage, (counts.get(shipment.stage) ?? 0) + 1);
  }

  const metrics = [
    {
      id: 'cases',
      label: 'Loaded cases',
      value: total,
      tone: 'primary',
    },
    {
      id: 'transit',
      label: 'In transit',
      value: counts.get('in_transit') ?? 0,
      tone: 'info',
    },
    {
      id: 'delivered',
      label: 'Delivered',
      value: counts.get('delivered') ?? 0,
      tone: 'success',
    },
    {
      id: 'hold',
      label: 'On hold',
      value: counts.get('on_hold') ?? 0,
      tone: 'warning',
    },
  ] as const;

  return (
    <section
      className="platform-admin-overview"
      data-testid="platform-admin-dashboard"
      aria-labelledby="platform-admin-heading"
    >
      <header className="platform-admin-overview__header">
        <div className="platform-admin-overview__copy">
          <span className="eyebrow">Platform workspace</span>
          <h2 id="platform-admin-heading">Operations overview</h2>
          <p>
            Counts and stage shares from {total} currently loaded {total === 1 ? 'case' : 'cases'}.
          </p>
        </div>
        <div className="platform-admin-overview__actions" role="group" aria-label="Quick actions">
          <Button variant="primary" onClick={onOpenCases}>
            Open case queue
          </Button>
          <Button variant="secondary" onClick={onOpenStatus}>
            Status and limits
          </Button>
        </div>
      </header>

      <div className="platform-admin-metrics" role="group" aria-label="Case metrics">
        {metrics.map((metric) => {
          const share = total > 0 ? Math.round((metric.value / total) * 1000) / 10 : null;
          const hint =
            metric.id === 'cases'
              ? 'In the current case list'
              : share === null
                ? 'No cases loaded yet'
                : `${share}% of loaded cases`;

          return (
            <article
              className="card platform-admin-metric"
              data-tone={metric.tone}
              data-testid={`admin-metric-${metric.id}`}
              key={metric.id}
            >
              <span className="platform-admin-metric__label">{metric.label}</span>
              <strong className="platform-admin-metric__value">{metric.value}</strong>
              <span className="platform-admin-metric__hint">{hint}</span>
            </article>
          );
        })}
      </div>

      <section className="card platform-admin-stage-panel" aria-labelledby="admin-stage-heading">
        <header className="platform-admin-stage-panel__header">
          <div>
            <h3 id="admin-stage-heading">Case stage distribution</h3>
            <p>Share of cases currently loaded in this workspace.</p>
          </div>
          <span className="platform-admin-stage-panel__total">
            {total} {total === 1 ? 'case' : 'cases'}
          </span>
        </header>

        {total === 0 ? (
          <p className="platform-admin-stage-panel__empty" role="status">
            No cases are loaded yet. Stage percentages will appear when cases are available.
          </p>
        ) : (
          <ol className="platform-admin-stage-chart">
            {SHIPMENT_STATUSES.map((stage) => {
              const count = counts.get(stage) ?? 0;
              const share = Math.round((count / total) * 1000) / 10;
              return (
                <li
                  className="platform-admin-stage-chart__item"
                  data-testid={`admin-stage-${stage}`}
                  key={stage}
                >
                  <div className="platform-admin-stage-chart__summary">
                    <span>{SHIPMENT_STATUS_LABELS[stage]}</span>
                    <span>
                      {count} {count === 1 ? 'case' : 'cases'} · <strong>{share}%</strong>
                    </span>
                  </div>
                  <div className="platform-admin-stage-chart__track" aria-hidden="true">
                    <span
                      className="platform-admin-stage-chart__fill"
                      data-stage={stage}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </section>
  );
}

/** One dashboard per audience, with compact counts and a single next action. */
export function DashboardPage() {
  const {
    user,
    current,
    detail,
    shipments,
    error,
    busy,
    token,
    sampleRole,
    actionFor,
    openTarget,
    handleCheckedIn,
  } = useWorkspace();
  const navigate = useNavigate();

  if (!user) return <StatePanel variant="loading" />;
  if (busy && shipments.length === 0) return <StatePanel variant="loading" />;

  if (user.role === 'driver') {
    return (
      <RoleHome
        eyebrow="Driver workspace"
        heading="Your delivery"
        description="One assigned case and one manual check-in. No ZRA status feed."
        tiles={[]}
        activity={[]}
        actions={[{ label: 'Open case file', onClick: () => navigate('/check-in'), primary: true }]}
      >
        <div className="checkin-card" data-testid="checkin-card">
          {token && detail ? (
            <DriverCheckIn token={token} shipment={detail} onCheckedIn={handleCheckedIn} />
          ) : (
            <StatePanel variant="loading" />
          )}
        </div>
      </RoleHome>
    );
  }

  if (user.role === 'client_viewer') {
    if (!current) {
      return (
        <StatePanel
          variant="empty"
          title="No cases yet"
          message="Open a new case to start the manual workflow."
          action={
            <Button variant="primary" onClick={() => navigate('/cases?new=1')}>
              Open a new case
            </Button>
          }
        />
      );
    }
    const action = actionFor(current);
    return (
      <div className="dashboard dashboard--importer">
        <ImporterProgress activeIndex={importerStepIndex(current.stage, current.assignedAgentId)} />
        <ImporterHome
          reference={current.reference}
          clientName={current.clientName}
          stage={current.stage}
          origin={current.origin ?? 'Border'}
          entryPoint={entryPointFor(current.consignment)}
          destination={current.destination ?? 'Lusaka ICD'}
          simulateMovement={Boolean(sampleRole)}
          updatedLabel={relativeTimeFor(current.updatedAt)}
          actionText={`${action.label} · ${action.detail}`}
          recentCases={shipments
            .filter((item) => item.id !== current.id)
            .map((item) => ({ id: item.id, reference: item.reference, stage: item.stage }))}
          onOpenCase={() => navigate(`/cases/${current.id}`)}
          onSelectCase={(id) => navigate(`/cases/${id}`)}
          onNewCase={() => navigate('/cases?new=1')}
          onAgents={() => navigate('/agents')}
          onProfile={() => navigate('/settings')}
          hideNavigation
        />
      </div>
    );
  }

  const isAdmin = user.role === 'platform_admin';

  if (isAdmin && shipments.length === 0 && error) {
    return <StatePanel variant="error" title="Cases could not be loaded" message={error} />;
  }

  if (shipments.length === 0 && !isAdmin) {
    return (
      <StatePanel
        variant="empty"
        title="No cases are assigned to this account yet"
        message="Ask your agency to assign a case, or refresh the list."
        action={
          <Button variant="primary" onClick={() => navigate('/cases')}>
            Open case queue
          </Button>
        }
      />
    );
  }

  if (isAdmin) {
    return (
      <PlatformAdminOverview
        shipments={shipments}
        onOpenCases={() => navigate('/cases')}
        onOpenStatus={() => navigate('/status')}
      />
    );
  }

  const action = current ? actionFor(current) : null;
  const trailer = current ? trailerMetricsForStage(current.stage) : null;

  return (
    <RoleHome
      eyebrow="Agency workspace"
      heading="Your workspace"
      description="Manual case records, reviews and stage history for this account."
      photo={cropForRole(user.role)}
      visualHero={
        current && trailer ? (
          <div style={{ display: 'grid', gap: 'var(--space-4)', marginTop: 'var(--space-3)' }}>
            <TruckHeroVisual
              reference={current.reference}
              stage={current.stage}
              compartments={trailer.compartments}
              progressPct={trailer.progressPct}
            />
            <div className="visual-bento">
              <CorridorMapCard
                origin={current.origin ?? 'Border'}
                entryPoint={entryPointFor(current.consignment)}
                destination={current.destination ?? 'Lusaka ICD'}
                stage={current.stage}
                simulateMovement={Boolean(sampleRole)}
              />
              <CargoBayPreview
                stage={current.stage}
                title="Active corridor"
                caption={`${current.clientName} · ${goodsSummary(current.consignment)}`}
              />
            </div>
          </div>
        ) : null
      }
      tiles={[
        {
          label: 'Cases',
          value: String(shipments.length),
          hint: 'Available to this account',
          onClick: () => navigate('/cases'),
        },
        {
          label: 'Stage records',
          value: String(detail?.events.length ?? 0),
          hint: 'In the selected case',
          onClick: () => current && navigate(`/cases/${current.id}/activity`),
        },
        {
          label: 'Review drafts',
          value: 'Open',
          hint: 'In the case file',
          onClick: () => current && navigate(`/cases/${current.id}/review`),
        },
      ]}
      activity={(detail?.events ?? []).map((event) => ({
        label: SHIPMENT_STATUS_LABELS[event.toStage],
        meta: `${formatDateTime(event.createdAt) ?? 'Time not recorded'} · agency record`,
      }))}
      actions={[
        {
          label: 'Open case queue',
          onClick: () => navigate('/cases'),
          primary: true,
        },
        {
          label: 'Status and limits',
          onClick: () => navigate('/status'),
        },
        { label: 'Guidance', onClick: () => navigate('/guidance') },
      ]}
    >
      {action ? (
        <section className="card needs-action" aria-labelledby="needs-action-heading">
          <span className="eyebrow">Needs your action</span>
          <h2 id="needs-action-heading">{action.detail}</h2>
          <Button variant="primary" onClick={() => openTarget(action.target)}>
            {action.label}
          </Button>
        </section>
      ) : null}
      {current ? (
        <p className="hint">
          Current case: {current.reference} · {roleLabel(user.role)} ·{' '}
          {goodsSummary(current.consignment)}
        </p>
      ) : null}
    </RoleHome>
  );
}
