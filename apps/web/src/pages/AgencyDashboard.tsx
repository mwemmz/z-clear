import { IconArrowRight } from '@tabler/icons-react';
import { SHIPMENT_STATUS_LABELS, stageProgress } from '@zclear/shared';
import { Link } from 'react-router-dom';
import type { ShipmentSummary } from '../api';
import { caseBadge } from '../app/portlink';
import { useWorkspace } from '../app/WorkspaceContext';
import { actorLabel } from '../presentation';
import { Button } from '../ui';
import { PortLinkBadge, PortLinkPhoto } from './PortLinkCase';

const WORKFLOW = ['Documents', 'Draft review', 'Submission', 'Release', 'Delivery'] as const;

function workflowIndex(stage: ShipmentSummary['stage'], next: string): number {
  const progress = stageProgress(stage);
  if (progress < 0) return -1;
  if (next === 'case-review') return 1;
  if (progress >= 6) return 4;
  if (progress >= 4) return 3;
  return progress >= 1 ? 2 : 0;
}

export function AgencyDashboard({ current }: { current: ShipmentSummary }) {
  const { actionFor, detail, error, openTarget, shipments, user, sampleRole } = useWorkspace();
  const action = actionFor(current);
  const casePath = `/cases/${current.id}`;
  const events = detail?.id === current.id ? detail.events : undefined;
  const recent = events?.slice(-3).reverse();
  const activeStep = workflowIndex(current.stage, action.target);
  const route = [current.origin, current.destination].filter(Boolean).join(' → ');
  const clientName = sampleRole
    ? current.clientName.replace(/ \(sample\)$/i, '')
    : current.clientName;
  const time = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const counts = [
    {
      title: 'Open cases',
      count: shipments.filter(({ stage }) => stage !== 'delivered').length,
      hint: 'Assigned to your workspace',
      to: '/cases',
    },
    {
      title: 'Review next',
      count: shipments.filter((shipment) => actionFor(shipment).target === 'case-review').length,
      hint: 'Review is the next case action',
      to: '/reviews',
    },
    {
      title: 'On hold',
      count: shipments.filter(({ stage }) => stage === 'on_hold').length,
      hint: 'Cases with a recorded hold',
      to: '/cases',
    },
  ];

  return (
    <section className="portlink-page portlink-desk" aria-labelledby="clearance-desk-title">
      <header className="portlink-page-heading">
        <h2 id="clearance-desk-title">Clearance desk</h2>
        <time className="portlink-mono portlink-desk__date">
          {new Intl.DateTimeFormat('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }).format(new Date())}
        </time>
      </header>

      <div className="portlink-desk__grid">
        <section className="portlink-hero" aria-label="Current case">
          <PortLinkPhoto kind="yard" caseLink={{ reference: current.reference, to: casePath }} />
          <div className="portlink-hero__copy">
            <div className="portlink-hero__identity">
              <span className="portlink-mono">
                Current case{' '}
                <span className="portlink-hero__desktop-reference">
                  / <Link to={casePath}>{current.reference}</Link>
                </span>
              </span>
              <span className="portlink-hero__phone-badge">
                <PortLinkBadge {...caseBadge(current.stage, action.target === 'case-review')} />
              </span>
            </div>
            <h3>{clientName}</h3>
            <p className="portlink-hero__route">{route || 'Route not recorded'}</p>
            <p className="portlink-hero__hint">
              {action.target === 'case-review'
                ? 'Check the draft and its review status.'
                : action.detail}
            </p>
            <div className="portlink-hero__actions">
              <Button variant="primary" onClick={() => openTarget(action.target)}>
                {action.target === 'case-review' ? 'Review draft' : action.label}{' '}
                <IconArrowRight size={20} stroke={1.65} aria-hidden="true" />
              </Button>
              <Link to={casePath}>
                Open case file <IconArrowRight size={16} stroke={1.65} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section
          className="portlink-card portlink-case-queue"
          aria-labelledby="portlink-queue-heading"
        >
          <header className="portlink-card-heading">
            <h3 id="portlink-queue-heading">Case queue</h3>
            <span className="portlink-mono">{String(shipments.length).padStart(2, '0')}</span>
          </header>
          <ul>
            {shipments.slice(0, 3).map((shipment) => (
              <li key={shipment.id}>
                <Link
                  className="portlink-queue-row"
                  data-current={shipment.id === current.id || undefined}
                  to={`/cases/${shipment.id}`}
                >
                  <span>
                    <strong className="portlink-mono">{shipment.reference}</strong>
                    <span className="portlink-queue-row__client">{shipment.clientName}</span>
                  </span>
                  <PortLinkBadge
                    {...caseBadge(shipment.stage, actionFor(shipment).target === 'case-review')}
                  />
                </Link>
              </li>
            ))}
          </ul>
          <Link className="portlink-card-link" to="/cases">
            View all cases <IconArrowRight size={16} stroke={1.65} aria-hidden="true" />
          </Link>
        </section>

        <div className="portlink-desk__workflow">
          <nav className="portlink-counts" aria-label="Case shortcuts">
            {counts.map(({ title, count, hint, to }) => (
              <Link
                className="portlink-card portlink-count"
                data-testid="home-tile"
                key={title}
                to={to}
              >
                <span>{title}</span>
                <strong>{String(count).padStart(2, '0')}</strong>
                <small>{hint}</small>
              </Link>
            ))}
          </nav>
          <section
            className="portlink-card portlink-workflow"
            aria-labelledby="portlink-workflow-heading"
          >
            <header className="portlink-card-heading">
              <h3 id="portlink-workflow-heading">Case workflow</h3>
              <span className="portlink-mono">{current.reference}</span>
            </header>
            <ol>
              {WORKFLOW.map((label, index) => (
                <li
                  key={label}
                  aria-current={index === activeStep ? 'step' : undefined}
                  data-done={index < activeStep || undefined}
                >
                  <span className="portlink-mono" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {label}
                </li>
              ))}
            </ol>
            <Link className="portlink-card-link" to={`${casePath}/activity`}>
              Last recorded stage · {SHIPMENT_STATUS_LABELS[current.stage]}
            </Link>
          </section>
        </div>

        <section
          className="portlink-card portlink-activity"
          aria-labelledby="portlink-activity-heading"
        >
          <header className="portlink-card-heading">
            <h3 id="portlink-activity-heading">Recent activity</h3>
            <span className="portlink-mono">{current.reference}</span>
          </header>
          {recent?.length ? (
            <ol data-testid="recent-activity">
              {recent.map((event) => {
                const date = new Date(event.createdAt);
                return (
                  <li key={event.id}>
                    <span aria-hidden="true" className="portlink-activity__dot" />
                    <span>
                      <strong>{SHIPMENT_STATUS_LABELS[event.toStage]}</strong>
                      <small>
                        {event.source === 'system'
                          ? 'System'
                          : actorLabel(event.actorUserId, {
                              currentUserId: user?.id,
                              assignedAgentId: current.assignedAgentId,
                              driverUserId: current.driverUserId,
                            })}
                      </small>
                    </span>
                    {Number.isFinite(date.getTime()) ? (
                      <time className="portlink-mono" dateTime={event.createdAt}>
                        {time.format(date)}
                      </time>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          ) : (
            <p role="status">
              {events
                ? 'No stage records yet.'
                : error
                  ? 'Stage records are unavailable.'
                  : 'Loading stage records…'}
            </p>
          )}
          <Link className="portlink-card-link" to={`${casePath}/activity`}>
            View activity <IconArrowRight size={16} stroke={1.65} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </section>
  );
}
