import { SHIPMENT_STATUS_LABELS } from '@zclear/shared';
import { useNavigate, useParams } from 'react-router-dom';
import { goodsSummary } from '../app/case-copy';
import { STAFF_ROLES, useWorkspace } from '../app/WorkspaceContext';
import { updatedLabelFor } from '../updatedLabel';
import { AgentReviews } from '../AgentReviews';
import { CaseStatus } from '../CaseStatus';
import { Checklist } from '../Checklist';
import { ComplianceAssistant } from '../ComplianceAssistant';
import { DriverCheckIn } from '../DriverCheckIn';
import { ImporterReviewDecision } from '../ImporterReviewDecision';
import { PaymentCapture } from '../PaymentCapture';
import { StageAction } from '../StageAction';
import { ValuationQuery } from '../ValuationQuery';
import { Button, PageHeader, StageTrack, StatePanel, StatusPill } from '../ui';

const TABS = ['overview', 'documents', 'review', 'payments', 'activity'] as const;
type Tab = (typeof TABS)[number];

function tabOf(value: string | undefined): Tab {
  return TABS.includes(value as Tab) ? (value as Tab) : 'overview';
}

/** One case, one header action, five task tabs. Panels stay mounted so a tab
 * change never loses in-progress form state; CSS hides the inactive panels. */
export function CaseDetailPage() {
  const { tab: tabParam } = useParams();
  const tab = tabOf(tabParam);
  const navigate = useNavigate();
  const {
    token,
    user,
    detail,
    current,
    shipments,
    caseRefreshKey,
    actionFor,
    openTarget,
    refreshCase,
    handleCheckedIn,
  } = useWorkspace();

  const shipment = detail ?? current;
  if (!token || !user || !shipment) {
    return (
      <StatePanel
        variant="empty"
        title="Case not found"
        message="Choose a case from the queue to open its file."
        action={
          <Button variant="primary" onClick={() => navigate('/cases')}>
            Open case queue
          </Button>
        }
      />
    );
  }

  const isStaff = STAFF_ROLES.includes(user.role);
  const isImporter = user.role === 'client_viewer';
  const isDriver = user.role === 'driver';
  const action = actionFor(shipment);
  // On the tab that already contains the action, the form is the single primary
  // control; a header button would duplicate it.
  const headerAction = action.target === `case-${tab}` ? null : action;
  const stage = shipment.stage;

  return (
    <section
      className="page case-page"
      data-testid="agent-workspace"
      aria-labelledby="case-heading"
    >
      <PageHeader
        title={shipment.reference}
        description={`${shipment.clientName} · ${SHIPMENT_STATUS_LABELS[stage]} · manual record`}
        badges={
          isImporter
            ? [{ label: 'Simulated' }]
            : isStaff
              ? [{ label: 'Manual record' }, { label: 'Simulated' }]
              : []
        }
        actions={
          headerAction ? (
            <Button variant="primary" onClick={() => openTarget(headerAction.target)}>
              {headerAction.label}
            </Button>
          ) : null
        }
      />

      <div className="case-header">
        <div>
          <h2 id="case-heading" className="sr-only">
            Case {shipment.reference}
          </h2>
          <StageTrack stage={stage} updatedLabel={updatedLabelFor(shipment.updatedAt)} />
        </div>
        <StatusPill tone={stage === 'on_hold' ? 'warning' : 'info'}>
          {SHIPMENT_STATUS_LABELS[stage]}
        </StatusPill>
      </div>

      <nav className="case-tabs" aria-label="Case sections">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            aria-controls={`case-panel-${name}`}
            onClick={() => navigate(`/cases/${shipment.id}/${name}`)}
          >
            {name.charAt(0).toUpperCase() + name.slice(1)}
          </button>
        ))}
      </nav>

      <div className="case-panels" id="case-content-detail">
        <section
          id="case-panel-overview"
          className="case-panel"
          data-active={tab === 'overview' || undefined}
          role="tabpanel"
          aria-labelledby="case-heading"
        >
          <div className="card">
            <h2>Case file</h2>
            <dl className="case">
              <dt>Reference</dt>
              <dd data-testid="case-reference">{detail?.reference ?? shipment.reference}</dd>
              <dt>Client</dt>
              <dd data-testid="case-client">{shipment.clientName}</dd>
              <dt>Route</dt>
              <dd data-testid="case-route">
                {shipment.origin && shipment.destination
                  ? `${shipment.origin} → ${shipment.destination}`
                  : 'Route not recorded'}
              </dd>
              <dt>Goods</dt>
              <dd data-testid="case-goods">{goodsSummary(shipment.consignment)}</dd>
              <dt>Current stage</dt>
              <dd data-testid="case-stage">{SHIPMENT_STATUS_LABELS[stage]}</dd>
            </dl>
            {shipment.holdReason ? (
              <p className="hold" data-testid="case-hold">
                On hold: {shipment.holdReason}
              </p>
            ) : null}
          </div>

          {isStaff && token ? (
            <div id="case-stage" className="case-section-target">
              <StageAction
                key={`stage-${caseRefreshKey}`}
                token={token}
                shipment={detail ?? { ...shipment, events: [] }}
                canUpdate={STAFF_ROLES.includes(user.role)}
                onUpdated={() => refreshCase(false)}
              />
            </div>
          ) : null}

          {isDriver && token && detail ? (
            <DriverCheckIn token={token} shipment={detail} onCheckedIn={handleCheckedIn} />
          ) : null}

          {isImporter && token ? (
            <CaseStatus key={`status-${caseRefreshKey}`} token={token} caseId={shipment.id} />
          ) : null}
        </section>

        <section
          id="case-panel-documents"
          className="case-panel"
          data-active={tab === 'documents' || undefined}
          role="tabpanel"
        >
          {isImporter && token ? (
            <div id="case-documents">
              <Checklist token={token} caseId={shipment.id} />
            </div>
          ) : (
            <StatePanel
              variant="empty"
              title="No document panel for this role"
              message="Document checklists are shown in the importer workspace."
            />
          )}
        </section>

        <section
          id="case-panel-review"
          className="case-panel"
          data-active={tab === 'review' || undefined}
          role="tabpanel"
        >
          {isStaff && token ? (
            <div id="case-review">
              <AgentReviews
                key={`reviews-${caseRefreshKey}`}
                token={token}
                shipments={shipments}
                onChanged={() => refreshCase(false)}
              />
            </div>
          ) : null}
          {isImporter && token ? (
            <>
              <div id="case-review">
                <ImporterReviewDecision
                  key={`decision-${caseRefreshKey}`}
                  token={token}
                  caseId={shipment.id}
                  onChanged={() => refreshCase(false)}
                />
              </div>
              <ValuationQuery
                key={`valuation-${caseRefreshKey}`}
                token={token}
                caseId={shipment.id}
              />
              <ComplianceAssistant token={token} caseId={shipment.id} />
            </>
          ) : null}
          {isDriver ? (
            <StatePanel
              variant="empty"
              title="No review panel for this role"
              message="Reviews stay with the importer and the clearing agency."
            />
          ) : null}
        </section>

        <section
          id="case-panel-payments"
          className="case-panel"
          data-active={tab === 'payments' || undefined}
          role="tabpanel"
        >
          {isDriver ? (
            <StatePanel
              variant="empty"
              title="No invoices for this role"
              message="Invoices and payment records stay with the agency and importer."
            />
          ) : token ? (
            <div id="case-payments">
              <PaymentCapture
                key={`payments-${caseRefreshKey}`}
                token={token}
                canRecord={isStaff}
                shipmentId={shipment.id}
              />
            </div>
          ) : null}
        </section>

        <section
          id="case-panel-activity"
          className="case-panel"
          data-active={tab === 'activity' || undefined}
          role="tabpanel"
        >
          <div className="card">
            <h2 id="timeline-heading">Stage history</h2>
            <p className="hint">
              Read-only timeline from the shipment event log. Manual agency records; not a ZRA
              status feed.
            </p>
            {detail?.events.length ? (
              <ol className="timeline">
                {detail.events.map((event) => (
                  <li key={event.id} className="timeline__item">
                    <span className="timeline__stage">{SHIPMENT_STATUS_LABELS[event.toStage]}</span>
                    <span className="timeline__meta">
                      {new Date(event.createdAt).toLocaleString()} ·{' '}
                      {event.actorUserId ? `by ${event.actorUserId.slice(0, 8)}` : 'by system'}
                    </span>
                    {event.note ? <p className="timeline__note">{event.note}</p> : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="empty">No stage changes recorded yet.</p>
            )}
          </div>
        </section>
      </div>
    </section>
  );
}
