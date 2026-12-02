import { useEffect, useState } from 'react';
import type { ImporterReviewState } from '@zclear/shared';
import { api, messageOf, type AgentReviewSummary, type ShipmentSummary } from './api';
import { Button, StatePanel } from './ui';
import { updatedLabelFor } from './updatedLabel';
import { PortLinkDraftReview } from './pages/PortLinkDraftReview';
import { Link } from 'react-router-dom';

const STATE_LABELS: Record<ImporterReviewState, string> = {
  draft: 'Draft',
  in_review: 'In review',
  queried: 'Queried',
  approved: 'Approved',
};

function nextAction(review: AgentReviewSummary): string {
  if (review.isStale) return 'Material edit after approval — review again';
  if (review.state === 'queried') return 'Answer importer query';
  if (review.state === 'in_review') return 'Waiting for importer';
  if (review.state === 'draft') return 'Finish and send';
  return 'Complete — keyed manually in ASYCUDA';
}

interface AgentReviewsProps {
  token: string;
  shipments: ShipmentSummary[];
  caseShipment?: ShipmentSummary;
  enabled?: boolean;
  onChanged?: () => Promise<void>;
}

interface ReviewRowProps {
  review: AgentReviewSummary;
  reference: string;
  clientName: string;
  token: string;
  caseShipment?: ShipmentSummary;
  onChanged: () => Promise<void>;
}

function ReviewRow({
  review,
  reference,
  clientName,
  token,
  caseShipment,
  onChanged,
}: ReviewRowProps) {
  const [message, setMessage] = useState(review.message ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: 'send' | 'revise'): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      if (action === 'send') {
        await api.sendReview(token, review.shipmentId, message.trim());
      } else {
        await api.reviseReview(token, review.id, message.trim());
      }
      await onChanged();
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }

  const status = (
    <>
      <div className="review-list__meta">
        <span className={`badge ${review.state === 'approved' ? 'badge--ok' : 'badge--warn'}`}>
          {STATE_LABELS[review.state]}
        </span>
        <span>{nextAction(review)}</span>
      </div>
      {review.query && <p className="review-list__note">Query: {review.query}</p>}
    </>
  );

  const actions = (
    <>
      {review.state === 'approved' && (
        <p className="review-list__approval" data-testid={`review-approval-${review.id}`}>
          Approved by {review.approvedBy ?? 'an agency user'} ·{' '}
          {updatedLabelFor(review.approvedAt ?? undefined) ?? 'time not recorded'} · Revision{' '}
          {review.revision}
        </p>
      )}
      {review.isStale && (
        <StatePanel
          variant="stale"
          action={
            <Button
              variant="ghost"
              data-testid={`review-refresh-${review.id}`}
              onClick={() => void onChanged()}
            >
              Refresh review
            </Button>
          }
        />
      )}
      {review.allowedActions.includes('send') && (
        <div className="review-list__action">
          <label htmlFor={`review-message-${review.id}`}>Message to importer</label>
          <textarea
            id={`review-message-${review.id}`}
            rows={2}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
          <Button
            loading={busy}
            disabled={message.trim().length === 0}
            onClick={() => void run('send')}
          >
            Send draft
          </Button>
        </div>
      )}
      {review.allowedActions.includes('revise') && (
        <div className="review-list__action">
          <label htmlFor={`review-revision-${review.id}`}>Corrected note</label>
          <textarea
            id={`review-revision-${review.id}`}
            rows={2}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
          <Button
            loading={busy}
            disabled={message.trim().length === 0}
            onClick={() => void run('revise')}
          >
            Send revision
          </Button>
        </div>
      )}
      {error && <StatePanel variant="error" message={error} />}
    </>
  );

  if (caseShipment) {
    return (
      <li>
        <PortLinkDraftReview review={review} shipment={caseShipment}>
          {status}
          {actions}
        </PortLinkDraftReview>
      </li>
    );
  }

  return (
    <li className="review-list__item">
      <div>
        <strong>{reference}</strong>
        <span className="review-list__sub">
          {clientName} · Revision {review.revision}
        </span>
      </div>
      {status}
      {review.draftFindings.length > 0 && (
        <ul className="review-list__findings" data-testid={`review-findings-${review.id}`}>
          {review.draftFindings.map((item) => (
            <li key={`${item.code}-${item.field ?? ''}`}>
              <span>{item.message}</span>
              <span className="review-list__pair">
                Draft: <strong>{item.draftValue ?? 'Not recorded'}</strong> · Record:{' '}
                <strong>{item.sourceValue ?? 'Not recorded'}</strong>
              </span>
            </li>
          ))}
        </ul>
      )}
      {actions}
    </li>
  );
}

/** Real staff inbox backed by GET /reviews; no sample ratings or mock cases. */
export function AgentReviews({
  token,
  shipments,
  caseShipment,
  enabled = true,
  onChanged,
}: AgentReviewsProps) {
  const [reviews, setReviews] = useState<AgentReviewSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const caseId = caseShipment?.id;

  async function reload(): Promise<void> {
    const result = await api.listReviews(token, caseId);
    setReviews(result);
    setError(null);
  }

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setBusy(true);
    setError(null);
    void (async () => {
      try {
        const result = await api.listReviews(token, caseId);
        if (!cancelled) {
          setReviews(result);
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) setError(messageOf(cause));
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, caseId, enabled]);

  const byId = new Map(shipments.map((shipment) => [shipment.id, shipment]));
  const matching = caseId ? reviews.filter((review) => review.shipmentId === caseId) : reviews;
  const visible = caseId
    ? matching.slice().sort((left, right) => right.revision - left.revision)
    : matching;

  return (
    <section
      className={caseId ? 'portlink-draft-list' : 'card workflow'}
      aria-label={caseId ? 'Case revisions' : 'Review inbox'}
    >
      {!caseId ? (
        <>
          <h2>Review inbox</h2>
          <p className="hint">
            Review drafts for this agency. Approval always binds to the exact revision shown.
          </p>
        </>
      ) : null}
      {error && (
        <StatePanel
          variant="error"
          message={error}
          action={
            <Button variant="ghost" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        />
      )}
      {busy && <StatePanel variant="loading" title="Loading reviews" />}
      {!busy && !error && visible.length === 0 && (
        <StatePanel
          variant="empty"
          title={caseId ? 'No draft revisions for this case' : 'No reviews have been sent yet'}
        />
      )}
      {visible.length > 0 && (
        <ul className="review-list">
          {visible.map((review) => {
            const shipment = byId.get(review.shipmentId);
            return (
              <ReviewRow
                key={review.id}
                review={review}
                token={token}
                caseShipment={caseShipment}
                reference={shipment?.reference ?? 'Case not in this list'}
                clientName={shipment?.clientName ?? 'Case not in this list'}
                onChanged={async () => {
                  await reload();
                  await onChanged?.();
                }}
              />
            );
          })}
        </ul>
      )}
      {caseId ? (
        <Link className="portlink-card-link" to="/reviews">
          View review inbox
        </Link>
      ) : null}
    </section>
  );
}
