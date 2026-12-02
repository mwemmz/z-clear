import { SHIPMENT_STATUS_LABELS } from '@zclear/shared';
import { useEffect, useState, type CSSProperties } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { goodsSummary, recordedValue } from '../app/case-copy';
import { isAgencyWorkspace } from '../app/portlink';
import { STAFF_ROLES, roleLabel, useWorkspace } from '../app/WorkspaceContext';
import { api } from '../api';
import { actorLabel, formatDateTime, relativeTimeFor } from '../presentation';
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
import { Frame } from '../photo/Frame';
import { RouteIllustration } from '../photo/RouteIllustration';
import { cropForStage } from '../config/photoStory';
import { PortLinkCaseHeading, PortLinkCaseOverview, PortLinkDocuments } from './PortLinkCase';
import {
  CargoBayPreview,
  CorridorMapCard,
  IsometricDocsFolder,
  TruckHeroVisual,
  trailerMetricsForStage,
} from '../visuals/LogisticsVisuals';

const TABS = ['overview', 'documents', 'review', 'payments', 'activity'] as const;
type Tab = (typeof TABS)[number];

function tabOf(value: string | undefined): Tab {
  return TABS.includes(value as Tab) ? (value as Tab) : 'overview';
}

interface DocumentRingProps {
  token: string;
  caseId: string;
  enabled: boolean;
  onOpen: () => void;
}

/** A visual readiness ring; staff and drivers never trigger the importer-only lookup. */
function DocumentRing({ token, caseId, enabled, onOpen }: DocumentRingProps) {
  const [counts, setCounts] = useState<{ ready: number; total: number } | null>(null);

  useEffect(() => {
    if (!enabled) {
      setCounts(null);
      return;
    }
    let active = true;
    api
      .getChecklist(token, caseId)
      .then((checklist) => {
        if (!active) return;
        setCounts({
          ready: checklist.rules.length - checklist.missingMandatory.length,
          total: checklist.rules.length,
        });
      })
      .catch(() => {
        if (active) setCounts(null);
      });
    return () => {
      active = false;
    };
  }, [token, caseId, enabled]);

  const ratio = counts && counts.total > 0 ? counts.ready / counts.total : 0;
  const label = counts
    ? `${counts.ready} of ${counts.total} checklist items ready`
    : 'Checklist count not available';

  return (
    <div className="case-overview__documents">
      <span className="eyebrow">Documents</span>
      <div className="case-overview__ring-row">
        <span
          className="case-overview__ring"
          style={{ '--readiness': ratio } as CSSProperties}
          role="img"
          aria-label={label}
        >
          <span>{counts ? `${counts.ready}/${counts.total}` : '—'}</span>
        </span>
        <div>
          <strong>
            {counts ? `${counts.ready} of ${counts.total} ready` : 'Checklist not loaded'}
          </strong>
          <Button variant="ghost" onClick={onOpen}>
            Open checklist
          </Button>
        </div>
      </div>
    </div>
  );
}

/** One case, one header action, five task tabs. Panels stay mounted so a tab
 * change never loses in-progress form state; CSS hides the inactive panels. */
export function CaseDetailPage() {
  const { caseId, tab: tabParam } = useParams();
  const tab = tabOf(tabParam);
  const navigate = useNavigate();
  const {
    token,
    user,
    detail: loadedDetail,
    shipments,
    error,
    caseRefreshKey,
    actionFor,
    openTarget,
    refreshCase,
    handleCheckedIn,
  } = useWorkspace();

  const detail = loadedDetail?.id === caseId ? loadedDetail : null;
  const shipment = detail ?? shipments.find(({ id }) => id === caseId);
  if (token && user && caseId && !shipment && !error) {
    return <StatePanel variant="loading" title="Loading case file" />;
  }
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
  const isAgency = isAgencyWorkspace(user.role);
  const isImporter = user.role === 'client_viewer';
  const isDriver = user.role === 'driver';
  const action = actionFor(shipment);
  // On the tab that already contains the action, the form is the single primary
  // control; a header button would duplicate it.
  const headerAction = action.target === `case-${tab}` ? null : action;
  const stage = shipment.stage;
  const updatedAt = formatDateTime(shipment.updatedAt);
  const updatedAgo = relativeTimeFor(shipment.updatedAt);
  const route =
    shipment.origin && shipment.destination
      ? `${shipment.origin} → ${shipment.destination}`
      : 'Route not recorded';
  const trailer = trailerMetricsForStage(stage);

  const content = (
    <>
      {!(isAgency && tab === 'review') && (
        <nav className="case-tabs" role="tablist" aria-label="Case sections">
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
      )}

      <div className="case-panels" id="case-content-detail">
        <section
          id="case-panel-overview"
          className="case-panel"
          data-active={tab === 'overview' || undefined}
          hidden={isAgency && tab !== 'overview'}
          role="tabpanel"
          aria-labelledby="case-heading"
        >
          {isAgency ? (
            <PortLinkCaseOverview
              shipment={shipment}
              action={action}
              token={token}
              active={tab === 'overview'}
              onAction={() => {
                if (action.target === 'case-overview') {
                  document.getElementById('case-stage')?.focus();
                } else {
                  openTarget(action.target, shipment.id);
                }
              }}
            />
          ) : (
            <article className="case-overview" data-testid="case-overview">
              <header className="case-overview__head">
                <div>
                  <h2 data-testid="case-reference">{detail?.reference ?? shipment.reference}</h2>
                  <p className="case-overview__client" data-testid="case-client">
                    {shipment.clientName}
                  </p>
                </div>
                <span className="case-overview__updated">
                  Updated {updatedAt ?? 'not recorded'}
                  {updatedAgo ? ` · ${updatedAgo}` : ''}
                </span>
              </header>

              <div className="case-overview__facts">
                <div className="case-overview__fact">
                  <span>Goods</span>
                  <strong data-testid="case-goods">{goodsSummary(shipment.consignment)}</strong>
                </div>
                <div className="case-overview__fact">
                  <span>Route</span>
                  <strong data-testid="case-route">{route}</strong>
                </div>
                <div className="case-overview__fact">
                  <span>Recorded value</span>
                  <strong>{recordedValue(shipment.consignment)}</strong>
                  <small>Your recorded value, not a customs assessment.</small>
                </div>
                <div className="case-overview__fact case-overview__fact--clock">
                  <span>Expected arrival</span>
                  <strong>Not recorded</strong>
                  <small>Recorded by the case team.</small>
                </div>
              </div>

              <div style={{ marginTop: 'var(--space-3)' }}>
                <TruckHeroVisual
                  reference={shipment.reference}
                  stage={stage}
                  compartments={trailer.compartments}
                  progressPct={trailer.progressPct}
                />
              </div>

              <div className="visual-bento" style={{ marginTop: 'var(--space-3)' }}>
                <CorridorMapCard
                  origin={shipment.origin ?? 'Border'}
                  destination={shipment.destination ?? 'Lusaka ICD'}
                  stage={stage}
                  darkSheet
                />
                <CargoBayPreview
                  stage={stage}
                  title="Cargo bay record"
                  caption={goodsSummary(shipment.consignment)}
                />
              </div>

              <div className="case-overview__route" aria-hidden="true">
                <RouteIllustration
                  route={[
                    { x: 40, y: 160, label: shipment.origin ?? 'Origin' },
                    { x: 120, y: 120 },
                    { x: 200, y: 100 },
                    { x: 280, y: 130 },
                    { x: 360, y: 60, label: shipment.destination ?? 'Destination' },
                  ]}
                  progress={stage === 'delivered' ? 1 : stage === 'in_transit' ? 0.6 : 0.3}
                />
              </div>

              <div className="case-overview__people">
                <span className="eyebrow">People on this case</span>
                <ul>
                  <li>
                    <strong>Importer</strong>
                    <span>{shipment.clientName}</span>
                  </li>
                  <li>
                    <strong>Clearing agent</strong>
                    <span>
                      {shipment.assignedAgentId
                        ? shipment.assignedAgentId === user.id
                          ? `You · ${roleLabel(user.role)}`
                          : 'Appointed to this case'
                        : 'Not appointed'}
                    </span>
                  </li>
                  <li>
                    <strong>Driver</strong>
                    <span>
                      {shipment.driverUserId
                        ? shipment.driverUserId === user.id
                          ? `You · ${roleLabel(user.role)}`
                          : 'Assigned to this case'
                        : 'Not recorded'}
                    </span>
                  </li>
                </ul>
              </div>

              <DocumentRing
                token={token}
                caseId={shipment.id}
                enabled={isImporter}
                onOpen={() => navigate(`/cases/${shipment.id}/documents`)}
              />

              {shipment.holdReason ? (
                <p className="hold" data-testid="case-hold">
                  On hold: {shipment.holdReason}
                </p>
              ) : null}
            </article>
          )}

          {isStaff && token ? (
            <div id="case-stage" className="case-section-target" tabIndex={-1}>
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
          hidden={isAgency && tab !== 'documents'}
          role="tabpanel"
        >
          {isAgency ? (
            <PortLinkDocuments token={token} caseId={shipment.id} enabled={tab === 'documents'} />
          ) : (
            <>
              <div className="visual-stage-banner" style={{ marginBottom: 'var(--space-3)' }}>
                <div className="visual-stage-banner__copy">
                  <span className="eyebrow">Clearance pack</span>
                  <h2 style={{ margin: 0 }}>Case documents</h2>
                </div>
                <IsometricDocsFolder className="visual-stage-banner__art" />
              </div>
              {isImporter && token ? (
                <div id="case-documents">
                  <Checklist token={token} caseId={shipment.id} />
                </div>
              ) : (
                <StatePanel
                  variant="empty"
                  title="Documents are managed by the importer"
                  message="Open the importer workspace to see the case checklist."
                />
              )}
            </>
          )}
        </section>

        <section
          id="case-panel-review"
          className="case-panel"
          data-active={tab === 'review' || undefined}
          hidden={isAgency && tab !== 'review'}
          role="tabpanel"
        >
          {isStaff && token ? (
            <div id="case-review">
              <AgentReviews
                key={`reviews-${caseRefreshKey}`}
                token={token}
                shipments={shipments}
                caseShipment={isAgency ? shipment : undefined}
                enabled={!isAgency || tab === 'review'}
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
              title="Reviews stay with the case team"
              message="The importer and clearing agency handle review questions."
            />
          ) : null}
        </section>

        <section
          id="case-panel-payments"
          className="case-panel"
          data-active={tab === 'payments' || undefined}
          hidden={isAgency && tab !== 'payments'}
          role="tabpanel"
        >
          {isDriver ? (
            <StatePanel
              variant="empty"
              title="Invoices are not part of the driver workspace"
              message="Payment records stay with the agency and importer."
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
          hidden={isAgency && tab !== 'activity'}
          role="tabpanel"
        >
          <div className="card">
            <h2 id="timeline-heading">Stage history</h2>
            <p className="hint">
              Read-only stage history recorded by the agency. Customs decisions stay in ASYCUDA
              World.
            </p>
            {detail?.events.length ? (
              <ol className="timeline">
                {detail.events.map((event) => (
                  <li key={event.id} className="timeline__item">
                    <span className="timeline__stage">{SHIPMENT_STATUS_LABELS[event.toStage]}</span>
                    <span className="timeline__meta">
                      {formatDateTime(event.createdAt) ?? 'Time not recorded'} ·{' '}
                      {relativeTimeFor(event.createdAt) ?? 'time not recorded'} ·{' '}
                      {actorLabel(event.actorUserId, {
                        currentUserId: user.id,
                        assignedAgentId: shipment.assignedAgentId,
                        driverUserId: shipment.driverUserId,
                      })}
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
    </>
  );

  return (
    <section
      className={`page case-page${isAgency ? ' portlink-page portlink-case' : ''}`}
      data-testid="agent-workspace"
      aria-labelledby="case-heading"
    >
      {isAgency ? (
        <>
          <PortLinkCaseHeading shipment={shipment} review={tab === 'review'} />
          {content}
        </>
      ) : (
        <>
          <PageHeader
            title={shipment.reference}
            description={shipment.clientName}
            actions={
              headerAction ? (
                <Button variant="primary" onClick={() => openTarget(headerAction.target)}>
                  {headerAction.label}
                </Button>
              ) : null
            }
          />
          <Frame
            photo={cropForStage(stage)}
            stageVariant="medium"
            className="page-frame"
            cockpit={
              <div className="case-cockpit">
                <div className="case-cockpit__head">
                  <h2 id="case-heading" className="sr-only">
                    Case {shipment.reference}
                  </h2>
                  <span className="case-cockpit__ref">{shipment.reference}</span>
                  <span className="case-cockpit__client">{shipment.clientName}</span>
                </div>
                <div className="case-cockpit__stage">
                  <StageTrack stage={stage} showStageLabel={false} />
                  <span data-testid="case-stage">
                    <StatusPill tone={stage === 'on_hold' ? 'warning' : 'info'}>
                      {SHIPMENT_STATUS_LABELS[stage]}
                    </StatusPill>
                  </span>
                </div>
                {headerAction ? (
                  <Button variant="primary" onClick={() => openTarget(headerAction.target)}>
                    {headerAction.label}
                  </Button>
                ) : null}
              </div>
            }
          >
            {content}
          </Frame>
        </>
      )}
    </section>
  );
}
