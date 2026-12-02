import { IconAlertTriangle, IconFileDescription } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import type { AgentReviewSummary, ShipmentSummary } from '../api';
import { goodsSummary } from '../app/case-copy';
import { formatDateTime } from '../presentation';
import { PortLinkBadge } from './PortLinkCase';

export function PortLinkDraftReview({
  review,
  shipment,
  children,
}: {
  review: AgentReviewSummary;
  shipment: ShipmentSummary;
  children: ReactNode;
}) {
  const findings = review.draftFindings;
  const count = findings.length;
  const goods = goodsSummary(shipment.consignment, { includeRoute: false });
  const revision = `Revision ${String(review.revision).padStart(2, '0')}`;

  return (
    <article className="portlink-review" aria-label={revision}>
      {count > 0 ? (
        <div className="portlink-review-notice">
          <IconAlertTriangle size={20} stroke={1.65} aria-hidden="true" />
          <div>
            <strong>
              {count === 1 ? 'One difference needs a check' : `${count} differences need a check`}
            </strong>
            <p>
              {count === 1
                ? findings[0]?.message
                : 'Check the flagged fields against the case record.'}
            </p>
          </div>
        </div>
      ) : null}
      <div className="portlink-case-grid">
        <section className="portlink-comparison" aria-label="Compare case record and draft">
          <header className="portlink-card-heading">
            <h3>Compare documents</h3>
            <span className="portlink-mono">{revision}</span>
          </header>
          <div className="portlink-comparison__columns">
            {(['sourceValue', 'draftValue'] as const).map((side) => {
              const source = side === 'sourceValue';
              return (
                <section className="portlink-card portlink-comparison__sheet" key={side}>
                  <h4>
                    <IconFileDescription size={20} stroke={1.65} aria-hidden="true" />
                    {source ? 'Recorded case' : 'Draft declaration'}
                  </h4>
                  <p className="portlink-mono">{source ? shipment.reference : revision}</p>
                  <dl>
                    <div>
                      <dt>Goods description</dt>
                      <dd>
                        {source
                          ? goods
                          : count
                            ? 'See checked fields below'
                            : 'No draft value provided'}
                      </dd>
                    </div>
                    {findings.map((item) => (
                      <div
                        className="portlink-comparison__value"
                        data-source={source || undefined}
                        key={`${item.code}-${item.field ?? ''}`}
                      >
                        <dt>{item.field?.replaceAll(/[_.]/g, ' ') || 'Checked value'}</dt>
                        <dd>{item[side] ?? 'Not recorded'}</dd>
                      </div>
                    ))}
                    <div>
                      <dt>{source ? 'Consignee' : 'Review note'}</dt>
                      <dd>
                        {source
                          ? shipment.clientName
                          : (review.message ?? 'No review note recorded')}
                      </dd>
                    </div>
                  </dl>
                </section>
              );
            })}
          </div>
        </section>
        <aside className="portlink-card portlink-review-check">
          <header className="portlink-card-heading">
            <h3>Draft check</h3>
            <PortLinkBadge
              label={count ? `${count} to verify` : 'No flags'}
              tone={count ? 'warning' : 'neutral'}
            />
          </header>
          {count ? (
            <ul data-testid={`review-findings-${review.id}`}>
              {findings.map((item) => (
                <li key={`${item.code}-${item.field ?? ''}`}>
                  <strong>{item.message}</strong>
                  <p>
                    Draft: {item.draftValue ?? 'Not recorded'} · Record:{' '}
                    {item.sourceValue ?? 'Not recorded'}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p>No differences were recorded for this revision.</p>
          )}
          <p>Agency review record. Customs assessment takes place in ASYCUDA World.</p>
          {children}
        </aside>
      </div>
      <footer className="portlink-review-footer">
        <span>{formatDateTime(review.updatedAt) ?? 'Time not recorded'}</span>
        <span className="portlink-mono">
          {review.state === 'draft' ? 'Not sent to importer' : review.state.replaceAll('_', ' ')}
        </span>
      </footer>
    </article>
  );
}
