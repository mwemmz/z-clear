import { SHIPMENT_STATUS_LABELS } from '@zclear/shared';
import { useNavigate } from 'react-router-dom';
import { goodsSummary, importerStepIndex } from '../app/case-copy';
import { roleLabel, useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { formatDateTime, relativeTimeFor } from '../presentation';
import { DriverCheckIn } from '../DriverCheckIn';
import { ProgrammeCard } from '../ProgrammeCard';
import { RoleHome } from '../RoleHome';
import { ImporterHome } from '../screens';
import { Button, ImporterProgress, StatePanel } from '../ui';
import {
  CargoBayPreview,
  CorridorMapCard,
  TruckHeroVisual,
  trailerMetricsForStage,
} from '../visuals/LogisticsVisuals';

/** One dashboard per audience, with compact counts and a single next action. */
export function DashboardPage() {
  const { user, current, detail, shipments, busy, token, actionFor, openTarget, handleCheckedIn } =
    useWorkspace();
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
          onFeaturePhone={() => navigate('/ussd')}
          hideNavigation
        >
          <ProgrammeCard onOpen={() => navigate('/rewards')} />
        </ImporterHome>
      </div>
    );
  }

  if (shipments.length === 0) {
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

  const isAdmin = user.role === 'platform_admin';
  const action = current ? actionFor(current) : null;
  const trailer = current ? trailerMetricsForStage(current.stage) : null;
  const recentActivity = (detail?.events ?? []).map((event) => ({
    label: SHIPMENT_STATUS_LABELS[event.toStage],
    meta: `${formatDateTime(event.createdAt) ?? 'Time not recorded'} · agency record`,
  }));

  return (
    <RoleHome
      eyebrow={isAdmin ? 'Platform workspace' : 'Agency workspace'}
      heading={isAdmin ? 'Operations overview' : 'Your workspace'}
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
              stageNumber={trailer.stageNumber}
              stageTotal={trailer.stageTotal}
            />
            <div className="visual-bento">
              <CorridorMapCard stage={current.stage} />
              <CargoBayPreview
                stage={current.stage}
                title="Corridor record"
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
      activity={recentActivity}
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
        ...(isAdmin ? [] : [{ label: 'Guidance', onClick: () => navigate('/guidance') }]),
      ]}
    >
      <ProgrammeCard onOpen={() => navigate('/rewards')} />
      {!isAdmin && action ? (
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
