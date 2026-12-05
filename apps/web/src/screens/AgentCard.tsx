import { Star } from '@phosphor-icons/react';
import type { AgentDirectoryEntry } from '../api';

function initials(name: string): string {
  return name
    .replace(/\(sample\)/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

/** Directory card: published fields and labelled sample ratings only. */
export function AgentCard({ agent }: { agent: AgentDirectoryEntry }) {
  const top = agent.recentRatings?.[0];
  return (
    <div className="agent-card">
      <span className="agent-card__avatar" aria-hidden="true">
        {initials(agent.agencyName)}
      </span>
      <div className="agent-card__body">
        <strong className="agent-card__name">{agent.agencyName}</strong>
        <small className="agent-card__where">
          {agent.location}
          {agent.serviceArea ? ` · ${agent.serviceArea}` : ''}
        </small>
        <div className="agent-card__rating">
          {agent.ratingAverage == null ? (
            <span className="agent-card__none">No ratings yet</span>
          ) : (
            <>
              <Star size={16} weight="fill" aria-hidden="true" />
              <b>{agent.ratingAverage.toFixed(1)}</b>
              <span>
                {agent.ratingCount} {agent.ratingCount === 1 ? 'rating' : 'ratings'}
                {(agent.recentRatings ?? []).some((item) => item.isSample) ? ' · sample data' : ''}
              </span>
            </>
          )}
        </div>
        {top ? (
          <p className="agent-card__quote">
            “{top.comment}” <small>{top.reviewer}</small>
          </p>
        ) : null}
        <div className="agent-card__tags">
          {(agent.languages ?? '')
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
            .map((language) => (
              <span key={language} className="agent-card__tag">
                {language}
              </span>
            ))}
          <span
            className="agent-card__tag agent-card__tag--warn"
            data-testid={`agent-licence-${agent.id}`}
          >
            {agent.licenceNotice}
          </span>
        </div>
      </div>
    </div>
  );
}
