import {
  IconArrowRight,
  IconArrowUpRight,
  IconFileDescription,
  IconPackages,
  IconRoute,
} from '@tabler/icons-react';
import type { NextAction } from '@zclear/shared';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type ShipmentDocumentView, type ShipmentSummary } from '../api';
import { goodsSummary, recordedValue } from '../app/case-copy';
import { caseBadge, type PortLinkBadgeTone } from '../app/portlink';
import { formatDateTime } from '../presentation';
import { Button } from '../ui';

export function PortLinkBadge({ label, tone }: { label: string; tone: PortLinkBadgeTone }) {
  return (
    <span className="portlink-badge" data-tone={tone}>
      {label}
    </span>
  );
}

export function PortLinkPhoto({
  kind,
  caseLink,
}: {
  kind: 'yard' | 'profile';
  caseLink?: { reference: string; to: string };
}) {
  return (
    <figure className={`portlink-photo portlink-photo--${kind}`}>
      <img
        src={kind === 'yard' ? '/portlink/freight-yard.png' : '/portlink/truck-profile.png'}
        alt=""
        width="1536"
        height="864"
        decoding="async"
        loading={kind === 'profile' ? 'lazy' : undefined}
        fetchPriority={kind === 'yard' ? 'high' : undefined}
      />
      {caseLink ? (
        <Link className="portlink-photo__reference portlink-mono" to={caseLink.to}>
          {caseLink.reference}
        </Link>
      ) : null}
      <figcaption>Freight illustration</figcaption>
    </figure>
  );
}

export function PortLinkCaseHeading({
  shipment,
  review,
}: {
  shipment: ShipmentSummary;
  review: boolean;
}) {
  return (
    <header className="portlink-page-heading portlink-case-heading case-header">
      <div>
        <h2 id="case-heading" data-testid={review ? undefined : 'case-reference'}>
          {review ? 'Review draft' : shipment.reference}
        </h2>
        <p data-testid="case-client">
          {review ? (
            <>
              <span data-testid="case-reference">{shipment.reference}</span> ·{' '}
            </>
          ) : null}
          {shipment.clientName}
          {!review ? ` · ${goodsSummary(shipment.consignment, { includeRoute: false })}` : ''}
        </p>
      </div>
      <div className="portlink-case-heading__actions">
        {!review ? (
          <span data-testid="case-stage">
            <PortLinkBadge {...caseBadge(shipment.stage)} />
          </span>
        ) : null}
        <Link className="portlink-secondary" to={review ? `/cases/${shipment.id}/overview` : '/'}>
          {review ? 'Back to case' : 'Back to desk'}{' '}
          <IconArrowUpRight size={20} stroke={1.65} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}

export function PortLinkDocuments({
  token,
  caseId,
  enabled,
  preview,
}: {
  token: string;
  caseId: string;
  enabled: boolean;
  preview?: boolean;
}) {
  const [result, setResult] = useState<{
    token: string;
    caseId: string;
    documents: ShipmentDocumentView[] | null;
  }>();
  const current = result?.token === token && result.caseId === caseId ? result : undefined;
  const documents = current?.documents;

  useEffect(() => {
    if (!enabled) return;
    let ignore = false;
    api.listShipmentDocuments(token, caseId).then(
      (items) => {
        if (!ignore) setResult({ token, caseId, documents: items });
      },
      () => {
        if (!ignore) setResult({ token, caseId, documents: null });
      },
    );
    return () => {
      ignore = true;
    };
  }, [enabled, token, caseId]);

  return (
    <section
      className="portlink-card portlink-documents"
      aria-label={preview ? 'Case documents preview' : 'Case documents'}
    >
      <header className="portlink-card-heading">
        <h3>Documents</h3>
        {documents ? (
          <span className="portlink-mono">{String(documents.length).padStart(2, '0')}</span>
        ) : null}
      </header>
      {documents?.length ? (
        <ul>
          {(preview ? documents.slice(0, 2) : documents).map((doc) => (
            <li key={doc.id}>
              <IconFileDescription size={20} stroke={1.65} aria-hidden="true" />
              <strong>{doc.label}</strong>
              <PortLinkBadge
                label={doc.status.replaceAll('_', ' ')}
                tone={doc.status === 'verified' ? 'positive' : 'neutral'}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p role="status">
          {documents
            ? 'No documents recorded for this case.'
            : current
              ? 'Case documents are unavailable.'
              : 'Loading case documents…'}
        </p>
      )}
      {preview ? (
        <Link className="portlink-card-link" to={`/cases/${caseId}/documents`}>
          View documents <IconArrowRight size={16} stroke={1.65} aria-hidden="true" />
        </Link>
      ) : null}
    </section>
  );
}

export function PortLinkCaseOverview({
  shipment,
  action,
  token,
  active,
  onAction,
}: {
  shipment: ShipmentSummary;
  action: NextAction;
  token: string;
  active: boolean;
  onAction: () => void;
}) {
  const path = `/cases/${shipment.id}`;
  const goods = goodsSummary(shipment.consignment, { includeRoute: false });
  const route = [shipment.origin, shipment.destination].filter(Boolean).join(' → ');
  return (
    <article className="portlink-case-overview" data-testid="case-overview">
      <div className="portlink-case-grid">
        <PortLinkPhoto kind="profile" />
        <section className="portlink-next-action" aria-label="Next action">
          <span className="portlink-mono">Next action</span>
          <h3>{action.target === 'case-review' ? 'Review the draft' : action.label}</h3>
          <p>
            {action.target === 'case-review'
              ? 'Check the case record against the draft before sharing it.'
              : action.detail}
          </p>
          <Button variant="primary" onClick={onAction}>
            {action.target === 'case-review' ? 'Open draft review' : action.label}
            <IconArrowRight size={20} stroke={1.65} aria-hidden="true" />
          </Button>
        </section>
        <section className="portlink-card portlink-route" aria-label="Recorded route">
          <header className="portlink-card-heading">
            <h3>Recorded route</h3>
            <IconRoute size={20} stroke={1.65} aria-hidden="true" />
          </header>
          <p className="sr-only" data-testid="case-route">
            {route || 'Route not recorded'}
          </p>
          <div className="portlink-route__places">
            <span>
              <strong>{shipment.origin || 'Not recorded'}</strong>
              <small>Origin</small>
            </span>
            <i aria-hidden="true" />
            <span>
              <strong>{shipment.destination || 'Not recorded'}</strong>
              <small>Destination</small>
            </span>
          </div>
          <div className="portlink-route__goods">
            <IconPackages size={20} stroke={1.65} aria-hidden="true" />
            <strong data-testid="case-goods">{goods}</strong>
            <span className="portlink-mono">{shipment.type}</span>
          </div>
        </section>
        <PortLinkDocuments token={token} caseId={shipment.id} enabled={active} preview />
      </div>
      <dl className="portlink-case-facts">
        <div>
          <dt>Last case update</dt>
          <dd>{formatDateTime(shipment.updatedAt) ?? 'Time not recorded'}</dd>
        </div>
        <div>
          <dt>Recorded value</dt>
          <dd>{recordedValue(shipment.consignment)}</dd>
        </div>
        <div>
          <dt>Clearing agent</dt>
          <dd>{shipment.assignedAgentId ? 'Appointed to this case' : 'Not appointed'}</dd>
        </div>
        <div>
          <dt>Driver</dt>
          <dd>{shipment.driverUserId ? 'Assigned to this case' : 'Not recorded'}</dd>
        </div>
        <div>
          <dt>Stage history</dt>
          <dd>
            <Link to={`${path}/activity`}>View activity</Link>
          </dd>
        </div>
      </dl>
    </article>
  );
}
