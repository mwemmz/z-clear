import type { ReactNode } from 'react';
import { StatusPill, type StatusTone } from './StatusPill';

interface Props {
  title: string;
  description?: string;
  badges?: Array<{ label: string; tone?: StatusTone }>;
  actions?: ReactNode;
}

/** One header pattern for every page: title, at most one helper line, one action slot. */
export function PageHeader({ title, description, badges = [], actions }: Props) {
  return (
    <div className="page-header">
      <div className="page-header__copy">
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
        {badges.length > 0 ? (
          <div className="page-header__badges">
            {badges.map((badge) => (
              <StatusPill key={badge.label} tone={badge.tone ?? 'info'}>
                {badge.label}
              </StatusPill>
            ))}
          </div>
        ) : null}
      </div>
      {actions ? <div className="page-header__actions">{actions}</div> : null}
    </div>
  );
}
