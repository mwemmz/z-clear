import { Button, PhotoSettingSwitcher, StatePanel, ThemeSwitcher, type StateVariant } from '../ui';

interface Props {
  email: string;
  roleLabel: string;
  onSignOut: () => void;
  onStatusLimits: () => void;
  onOpenDemoTools?: () => void;
  state?: StateVariant;
}

/** Profile/settings: the single entry point for themes and status labels. */
export function ProfilePanel({
  email,
  roleLabel,
  onSignOut,
  onStatusLimits,
  onOpenDemoTools,
  state,
}: Props) {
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
      <div className="profile-panel__section profile-panel__account">
        <span className="profile-panel__avatar" aria-hidden="true">
          {email.charAt(0).toUpperCase()}
        </span>
        <div>
          <span className="eyebrow">Account</span>
          <h2 id="profile-heading">Profile</h2>
          <p className="recent-cases__meta">{email}</p>
          <p>{roleLabel}</p>
        </div>
      </div>
      <div className="profile-panel__section profile-panel__wide">
        <strong>Colour theme</strong>
        <p className="recent-cases__meta">
          Saved on this phone. English first; Bemba and Nyanja strings next.
        </p>
        <ThemeSwitcher />
      </div>
      <div className="profile-panel__section">
        <strong>Login backdrop</strong>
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
        {onOpenDemoTools ? (
          <Button
            variant="secondary"
            className="profile-panel__demo-tools"
            onClick={onOpenDemoTools}
          >
            Demo tools
          </Button>
        ) : null}
      </div>
      <Button variant="ghost" className="profile-panel__signout" onClick={onSignOut}>
        Sign out
      </Button>
    </section>
  );
}
