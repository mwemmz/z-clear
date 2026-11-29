import { Button, PhotoSettingSwitcher, StatePanel, ThemeSwitcher, type StateVariant } from '../ui';

interface Props {
  email: string;
  roleLabel: string;
  onSignOut: () => void;
  onStatusLimits: () => void;
  state?: StateVariant;
}

/** Profile/settings: the single entry point for themes and status labels. */
export function ProfilePanel({ email, roleLabel, onSignOut, onStatusLimits, state }: Props) {
  if (state) {
    return (
      <section
        className="card profile-panel"
        data-testid="profile-panel"
        aria-labelledby="profile-heading"
      >
        <h2 className="sr-only" id="profile-heading">
          Profile
        </h2>
        <StatePanel variant={state} />
      </section>
    );
  }

  return (
    <section
      className="card profile-panel"
      data-testid="profile-panel"
      aria-labelledby="profile-heading"
    >
      <div className="profile-panel__section">
        <span className="eyebrow">Account</span>
        <h2 id="profile-heading">Profile</h2>
        <p className="recent-cases__meta">{email}</p>
        <p>{roleLabel}</p>
      </div>
      <div className="profile-panel__section">
        <strong>Colour theme</strong>
        <p className="recent-cases__meta">
          Saved on this phone. English first; Bemba and Nyanja strings next.
        </p>
        <ThemeSwitcher />
      </div>
      <div className="profile-panel__section">
        <strong>Photo backgrounds</strong>
        <PhotoSettingSwitcher />
      </div>
      <div className="profile-panel__section">
        <strong>Prototype details</strong>
        <p className="recent-cases__meta">
          What is real, simulated, mock or roadmap, and what this app cannot do.
        </p>
        <Button variant="secondary" data-testid="status-open" onClick={onStatusLimits}>
          Status and limits
        </Button>
      </div>
      <button type="button" onClick={onSignOut}>
        Sign out
      </button>
    </section>
  );
}
