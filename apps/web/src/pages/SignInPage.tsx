import { Button, ThemeSwitcher } from '../ui';
import { GUIDE_ROLES } from '../app/guide-roles';
import { SAMPLE_ROLE_LABELS, SAMPLE_ROLES, type SampleRole } from '../api';
import { useWorkspace } from '../app/WorkspaceContext';
import { useState } from 'react';
import homepageImage from '../../../../design/plates-src/homepage.png';

/** Sign-in is the only screen without the persistent shell. */
export function SignInPage() {
  const {
    login,
    loginSample,
    startDemoGuide,
    error,
    busy,
    appointmentNotice,
    dismissAppointmentNotice,
  } = useWorkspace();
  const [tab, setTab] = useState<'signin' | 'demo'>('signin');

  return (
    <main className="shell shell--login login-home">
      <a className="skip-link" href={tab === 'signin' ? '#signin-heading' : '#login-guide-heading'}>
        Skip to {tab === 'signin' ? 'sign in' : 'demo roles'}
      </a>

      <section className="login-home__hero" aria-labelledby="login-hero-heading">
        <img
          className="login-home__image"
          src={homepageImage}
          alt="Cargo trucks lined up at a border checkpoint"
          fetchPriority="high"
        />
        <div className="login-home__hero-copy">
          <p className="login-home__eyebrow">Clear your way forward</p>
          <h1 id="login-hero-heading">Your cargo journey, in clear view.</h1>
          <p>
            Keep shipments, documents and client updates together in one workspace built for
            clearing teams.
          </p>
          <ul className="login-home__features" aria-label="Workspace features">
            <li>Shipment visibility</li>
            <li>Document updates</li>
            <li>Client updates</li>
          </ul>
        </div>
        <p className="login-home__hero-note">One clear view from arrival to handoff.</p>
      </section>

      <section className="login-home__panel" aria-label="Account access">
        <div className="login-home__panel-content">
          <div className="login-single-card" data-mode={tab}>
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

            <div
              id="login-panel"
              key={tab}
              className={`login-mode login-mode--${tab}`}
              role="tabpanel"
              aria-labelledby={tab === 'signin' ? 'signin-heading' : 'login-guide-heading'}
            >
              {tab === 'signin' ? (
                <div className="login-panel__form">
                  <h2 id="signin-heading">Sign in</h2>
                  <p className="login-home__welcome">Welcome back. Sign in to continue.</p>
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
                  <p className="hint">Use credentials from your demo facilitator.</p>
                </div>
              ) : (
                <div className="login-panel__guide" aria-labelledby="login-guide-heading">
                  <h2 id="login-guide-heading">Try a demo role</h2>
                  <p>Tap a role to open its sample workspace. Each role sees only its own work.</p>
                  <Button
                    variant="primary"
                    data-testid="start-guided-demo"
                    disabled={busy}
                    onClick={() => void startDemoGuide()}
                  >
                    Start guided demo (9 steps)
                  </Button>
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
                  <details className="sample-entry">
                    <summary id="sample-entry-heading">
                      <strong>More sample roles</strong>
                    </summary>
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
                  </details>
                  <div>
                    <strong>Colour theme</strong>
                    <ThemeSwitcher />
                  </div>
                  <p className="hint">
                    Customs assessment and release still happen in ASYCUDA World. This app records
                    the workflow around them.
                  </p>
                </div>
              )}
            </div>
          </div>
          <button
            className="login-home__mode-switch"
            type="button"
            aria-controls="login-panel"
            aria-expanded={tab === 'demo'}
            onClick={() => setTab(tab === 'signin' ? 'demo' : 'signin')}
          >
            {tab === 'signin' ? 'Try a demo' : 'Back to sign in'}
          </button>
        </div>
      </section>
    </main>
  );
}
