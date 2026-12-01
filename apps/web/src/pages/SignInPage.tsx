import { Button, ThemeSwitcher } from '../ui';
import { GUIDE_ROLES } from '../app/guide-roles';
import { SAMPLE_ROLE_LABELS, SAMPLE_ROLES, type SampleRole } from '../api';
import { useWorkspace } from '../app/WorkspaceContext';
import { Frame } from '../photo/Frame';
import { cropForRole } from '../config/photoStory';
import { useState } from 'react';

/** Sign-in is the only screen without the persistent shell. */
export function SignInPage() {
  const { login, loginSample, error, busy, appointmentNotice, dismissAppointmentNotice } =
    useWorkspace();
  const [tab, setTab] = useState<'signin' | 'demo'>('signin');

  return (
    <main className="shell shell--login">
      <a className="skip-link" href="#signin-heading">
        Skip to sign in
      </a>

      <Frame photo={cropForRole('client_viewer')} stageVariant="tall" className="login-frame">
        <div className="login-single-card">
          <header className="login-brand">
            <span className="app-mark" aria-hidden="true">
              Z
            </span>
            <h1 data-plate-headline="true">Z Clear</h1>
          </header>

          {error ? (
            <p className="alert" role="alert">
              {error}
            </p>
          ) : null}
          {appointmentNotice ? (
            <p className="hint appointment-notice" data-testid="appointment-notice">
              {appointmentNotice}
              <button type="button" className="link-button" onClick={dismissAppointmentNotice}>
                Dismiss
              </button>
            </p>
          ) : null}

          <nav className="login-tabs" aria-label="Sign in options">
            <button
              type="button"
              className={tab === 'signin' ? 'login-tab login-tab--active' : 'login-tab'}
              onClick={() => setTab('signin')}
              aria-selected={tab === 'signin'}
            >
              Sign in
            </button>
            <button
              type="button"
              className={tab === 'demo' ? 'login-tab login-tab--active' : 'login-tab'}
              onClick={() => setTab('demo')}
              aria-selected={tab === 'demo'}
            >
              Try a demo
            </button>
          </nav>

          {tab === 'signin' ? (
            <div className="card login-panel__form">
              <h2 id="signin-heading">Sign in</h2>
              <form className="login" onSubmit={(event) => void login(event)}>
                <label htmlFor="email">Email</label>
                <input id="email" name="email" type="email" autoComplete="username" required />
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
                <button type="submit" disabled={busy}>
                  {busy ? 'Signing in…' : 'Sign in'}
                </button>
              </form>
              <p className="hint">Credentials are issued by your demo facilitator, not stored here.</p>
            </div>
          ) : (
            <div className="card login-panel__guide" aria-labelledby="login-guide-heading">
              <h2 id="login-guide-heading">Try a demo role</h2>
              <p>Tap a role to open its sample workspace. Each role sees only its own work.</p>
              <ul className="login-panel__roles">
                {GUIDE_ROLES.map(({ role, description }) => (
                  <li key={role}>
                    <Button
                      variant="secondary"
                      className="login-panel__role-card"
                      data-testid={`guide-login-${role}`}
                      disabled={busy}
                      onClick={() => void loginSample(role)}
                    >
                      <span className="login-panel__role-copy">
                        <strong>{SAMPLE_ROLE_LABELS[role]}</strong>
                        <span>{description}</span>
                      </span>
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="sample-entry" aria-labelledby="sample-entry-heading">
                <strong id="sample-entry-heading">More sample roles</strong>
                <p>Open another synthetic role. No sign-in, no network, nothing filed.</p>
                <div className="sample-entry__roles">
                  {SAMPLE_ROLES.map((role) => (
                    <button
                      key={role}
                      type="button"
                      data-testid={`sample-login-${role}`}
                      disabled={busy}
                      onClick={() => void loginSample(role as SampleRole)}
                    >
                      {SAMPLE_ROLE_LABELS[role]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <strong>Colour theme</strong>
                <ThemeSwitcher />
              </div>
              <p className="hint">
                Customs assessment and release still happen in ASYCUDA World. This app records the
                workflow around them.
              </p>
            </div>
          )}
        </div>
      </Frame>
    </main>
  );
}
