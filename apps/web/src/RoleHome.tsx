import type { ReactNode } from 'react';
import { Frame } from './photo/Frame';
import { cropForRole, type PhotoStoryEntry } from './config/photoStory';
import { Button, StatePanel, type StateVariant } from './ui';

export interface HomeTile {
  label: string;
  value: string;
  hint?: string;
  onClick?: () => void;
}

export interface HomeActivity {
  label: string;
  meta: string;
}

export interface HomeAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
}

interface Props {
  eyebrow: string;
  heading: string;
  description: string;
  tiles: HomeTile[];
  activity: HomeActivity[];
  actions: HomeAction[];
  photo?: PhotoStoryEntry;
  visualHero?: ReactNode;
  children?: ReactNode;
  state?: StateVariant;
}

/** One role home: Frame stage, visual hero, action card, tiles, activity and actions. */
export function RoleHome({
  eyebrow,
  heading,
  description,
  tiles,
  activity,
  actions,
  photo,
  visualHero,
  children,
  state,
}: Props) {
  if (state) {
    return (
      <section className="role-home" data-testid="role-home" aria-label={heading}>
        <StatePanel variant={state} />
      </section>
    );
  }

  const cockpit = (
    <div className="role-home__intro">
      <span className="eyebrow">{eyebrow}</span>
      <h2 style={{ margin: 0 }}>{heading}</h2>
      <p style={{ margin: 'var(--space-1) 0 0' }}>{description}</p>
    </div>
  );

  return (
    <section className="role-home" data-testid="role-home" aria-label={heading}>
      <Frame
        photo={photo ?? cropForRole('agent')}
        stageVariant="strip"
        className="page-frame page-frame--compact"
        cockpit={cockpit}
      >
        {children}

        {visualHero}

        {tiles.length > 0 && (
          <div className="role-home__tiles" style={{ marginTop: 'var(--space-4)' }}>
            {tiles.map((tile) => (
              <button
                type="button"
                className="home-tile"
                data-testid="home-tile"
                key={tile.label}
                onClick={tile.onClick}
              >
                <span className="home-tile__label">{tile.label}</span>
                <strong className="home-tile__value">{tile.value}</strong>
                {tile.hint && <span className="home-tile__hint">{tile.hint}</span>}
              </button>
            ))}
          </div>
        )}

        {activity.length > 0 && (
          <section className="card role-home__activity" aria-labelledby="recent-activity-heading">
            <h2 id="recent-activity-heading">Recent activity</h2>
            <ol className="activity-list" data-testid="recent-activity">
              {activity.map((item, index) => (
                <li className="activity-list__item" key={`${item.label}-${index}`}>
                  <strong>{item.label}</strong>
                  <span>{item.meta}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {actions.length > 0 && (
          <section className="role-home__actions" aria-label="Quick actions">
            {actions.map((action) => (
              <Button
                key={action.label}
                data-testid="quick-action"
                variant={action.primary ? 'primary' : 'secondary'}
                onClick={action.onClick}
              >
                {action.label}
              </Button>
            ))}
          </section>
        )}
      </Frame>
    </section>
  );
}
