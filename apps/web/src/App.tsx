import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Cards, UserCircle, UsersThree } from '@phosphor-icons/react';
import { SHIPMENT_STATUS_LABELS } from '@zclear/shared';
import { AgentDirectory } from './AgentDirectory';
import { AgentReviews } from './AgentReviews';
import { BottomNav } from './BottomNav';
import { CaseForm } from './CaseForm';
import { CaseStatus } from './CaseStatus';
import { CaseSwitcher } from './CaseSwitcher';
import { Checklist } from './Checklist';
import { LoyaltyPanel } from './LoyaltyPanel';
import { ModePills } from './ModePills';
import { PrototypeBanner } from './PrototypeBanner';
import { RoleHome } from './RoleHome';
import { ShellChrome, type AppView } from './ShellChrome';
import { StatusAndLimits } from './StatusAndLimits';
import { DriverCheckIn } from './DriverCheckIn';
import { ImporterReviewDecision } from './ImporterReviewDecision';
import { Mockups } from './mockups';
import { StageAction } from './StageAction';
import { ComplianceAssistant } from './ComplianceAssistant';
import { NotificationStatus } from './NotificationStatus';
import { PaymentCapture } from './PaymentCapture';
import { RegistryGuidance } from './RegistryGuidance';
import { ValuationQuery } from './ValuationQuery';
import { AgentWorkspace, CaseSheet, ImporterHome, ProfilePanel, type CaseSection } from './screens';
import { Button, StatePanel, ThemeSwitcher } from './ui';
import { updatedLabelFor } from './updatedLabel';
import {
  SAMPLE_ROLE_LABELS,
  SAMPLE_ROLES,
  api,
  messageOf,
  sampleRoleFromToken,
  type AppointmentResult,
  type SampleRole,
  type ShipmentDetail,
  type ShipmentSummary,
  type UserProfile,
} from './api';

const TOKEN_KEY = 'zclear_demo_token';

const ROLE_LABELS: Record<string, string> = {
  agency_owner: 'Agency owner',
  agent_staff: 'Clearing agent',
  client_viewer: 'Importer / client',
  platform_admin: 'Platform admin',
  driver: 'Driver',
};

const STAFF_ROLES = ['agency_owner', 'agent_staff', 'platform_admin'];

const GUIDE_ROLES = [
  {
    role: 'agent_staff',
    description: 'Reviews the case, asks questions and records invoices and payments.',
  },
  {
    role: 'client_viewer',
    description: 'Sees only their own case, checklist and approval questions.',
  },
  {
    role: 'platform_admin',
    description: 'Sets up the demo workspace and checks all tenant workflows.',
  },
  {
    role: 'driver',
    description: 'Sees an assigned shipment and records one manual check-in.',
  },
] as const;

type View = AppView;

const PHONE_LAYOUT_QUERY = '(max-width: 47.99rem)';

/** One navigation model per viewport: rail on screens, phone bar on phones. */
function usePhoneLayout(): boolean {
  const [phone, setPhone] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(PHONE_LAYOUT_QUERY).matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return;
    const media = window.matchMedia(PHONE_LAYOUT_QUERY);
    const update = () => setPhone(media.matches);
    update();
    if (media.addEventListener) {
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
    }
    media.addListener(update);
    return () => media.removeListener(update);
  }, []);

  return phone;
}

/** Plain-language goods summary; never dumps the raw consignment JSON. */
function goodsSummary(consignment: Record<string, unknown>): string {
  const value = (key: string): unknown => consignment[key];
  if (consignment.caseKind === 'vehicle') {
    const vehicle = value('vehicle');
    if (vehicle && typeof vehicle === 'object' && !Array.isArray(vehicle)) {
      const make = (vehicle as Record<string, unknown>).make;
      if (typeof make === 'string') return `Vehicle: ${make}`;
    }
    return 'Vehicle details recorded';
  }
  const goods = value('goods') ?? value('description');
  if (typeof goods === 'string') {
    const quantity = value('quantity');
    return typeof quantity === 'string' ? `goods: ${goods}, ${quantity}` : `goods: ${goods}`;
  }
  if (goods && typeof goods === 'object' && !Array.isArray(goods)) {
    const record = goods as Record<string, unknown>;
    const parts: string[] = [];
    if (typeof record.description === 'string') parts.push(record.description);
    if (typeof record.quantity !== 'undefined' && typeof record.unit === 'string') {
      parts.push(`${String(record.quantity)} ${record.unit}`);
    } else if (typeof record.quantity !== 'undefined') {
      parts.push(String(record.quantity));
    }
    if (typeof record.origin === 'string' && typeof record.portOfEntry === 'string') {
      parts.push(`${record.origin} → ${record.portOfEntry}`);
    }
    return parts.length > 0 ? parts.join(', ') : 'Goods details recorded';
  }
  return Object.keys(consignment).length === 0
    ? 'No goods summary recorded'
    : 'Goods details recorded';
}

export function App() {
  const [token, setToken] = useState<string>(() => sessionStorage.getItem(TOKEN_KEY) ?? '');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [shipments, setShipments] = useState<ShipmentSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ShipmentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showMockups, setShowMockups] = useState(false);
  const [showCaseForm, setShowCaseForm] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loyaltyOpen, setLoyaltyOpen] = useState(false);
  const [view, setView] = useState<View>('home');
  const [appointmentNotice, setAppointmentNotice] = useState<string | null>(null);
  const [caseRefreshKey, setCaseRefreshKey] = useState(0);
  const phoneLayout = usePhoneLayout();
  // A slow initial shipment load must not erase a case the importer has just
  // created while that request was in flight.
  const createdCaseRef = useRef(false);

  const firstId = shipments[0]?.id ?? null;
  const isAgent = user ? STAFF_ROLES.includes(user.role) : false;
  const sampleRole = sampleRoleFromToken(token);
  const current = shipments.find((item) => item.id === selectedId) ?? shipments[0] ?? null;
  const recentCases = shipments
    .filter((item) => item.id !== current?.id)
    .map((item) => ({ id: item.id, reference: item.reference, stage: item.stage }));
  const updatedLabel = updatedLabelFor(current?.updatedAt);
  const shellClassName = token
    ? isAgent
      ? 'shell shell--agent shell--with-rail'
      : 'shell shell--with-rail'
    : 'shell shell--login';
  const actionText = detail?.holdReason
    ? `Your agent left a note: ${detail.holdReason}`
    : 'Check the review draft before it is filed in ASYCUDA.';

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    setBusy(true);
    void (async () => {
      try {
        const [profile, list] = await Promise.all([api.me(token), api.listShipments(token)]);
        if (cancelled) return;
        setUser(profile);
        if (!createdCaseRef.current) {
          setShipments(list);
          setSelectedId(null);
        }
        setError(null);
      } catch (cause) {
        if (cancelled) return;
        // A stale session must never strand the user on a header and a bare
        // error. Clear it and return to the sign-in / sample workspace choice.
        sessionStorage.removeItem(TOKEN_KEY);
        setToken('');
        setUser(null);
        setShipments([]);
        setSelectedId(null);
        setDetail(null);
        setLoyaltyOpen(false);
        setError(
          `${messageOf(cause)}. Session cleared — sign in again or open the sample workspace.`,
        );
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!selectedId && firstId) {
      setSelectedId(firstId);
    }
  }, [firstId, selectedId]);

  useEffect(() => {
    if (!token || !selectedId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const result = await api.getShipment(token, selectedId);
        if (!cancelled) {
          setDetail(result);
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) setError(messageOf(cause));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, selectedId]);

  async function handleLogin(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '');
    const password = String(form.get('password') ?? '');
    setBusy(true);
    setError(null);
    createdCaseRef.current = false;
    try {
      const result = await api.login(email, password);
      sessionStorage.setItem(TOKEN_KEY, result.accessToken);
      setToken(result.accessToken);
      setUser(result.user);
      setAppointmentNotice(null);
      setView('cases');
      setLoyaltyOpen(false);
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }

  async function refreshCase(remount = true): Promise<void> {
    if (!token) return;
    const list = await api.listShipments(token);
    const nextId = selectedId ?? list[0]?.id ?? null;
    const nextDetail = nextId ? await api.getShipment(token, nextId) : null;
    setShipments(list);
    setDetail(nextDetail);
    if (remount) setCaseRefreshKey((value) => value + 1);
  }

  async function handleSampleLogin(role: SampleRole, reset = true): Promise<void> {
    setBusy(true);
    setError(null);
    createdCaseRef.current = false;
    try {
      if (reset) await api.resetSample();
      const result = await api.loginSample(role);
      sessionStorage.setItem(TOKEN_KEY, result.accessToken);
      setToken(result.accessToken);
      setUser(result.user);
      setSelectedId(null);
      setDetail(null);
      setAppointmentNotice(null);
      setView('cases');
      setShowCaseForm(false);
      setSheetOpen(false);
      setLoyaltyOpen(false);
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }

  function handleCaseCreated(shipment: ShipmentSummary): void {
    createdCaseRef.current = true;
    setShipments((currentCases) => [shipment, ...currentCases]);
    setSelectedId(shipment.id);
    setShowCaseForm(false);
    setError(null);
    setCaseRefreshKey((value) => value + 1);
  }

  function handleSignOut(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    createdCaseRef.current = false;
    setToken('');
    setUser(null);
    setShipments([]);
    setSelectedId(null);
    setDetail(null);
    setError(null);
    setSheetOpen(false);
    setLoyaltyOpen(false);
    setView('home');
    setCaseRefreshKey((value) => value + 1);
  }

  async function handleSampleReset(): Promise<void> {
    if (!sampleRole) return;
    setBusy(true);
    try {
      await api.resetSample();
      await refreshCase(false);
      setError(null);
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }

  function jumpToCaseSection(section: CaseSection): void {
    const targetId = {
      documents: 'case-documents',
      review: 'case-review',
      payments: 'case-payments',
    }[section];
    const target = document.getElementById(targetId);
    setSheetOpen(false);
    if (typeof target?.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'start' });
    }
    target?.focus();
  }

  function focusCaseContent(): void {
    const target = document.getElementById('case-content');
    if (typeof target?.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'start' });
    }
    target?.focus();
  }

  function handleHomeNav(): void {
    setView('home');
    focusCaseContent();
  }

  function handleCasesNav(): void {
    if (user?.role === 'client_viewer') {
      setView('home');
      setSheetOpen(true);
      return;
    }
    setView('cases');
    focusCaseContent();
  }

  function handleAgentsNav(): void {
    setView('agents');
    focusCaseContent();
  }

  function handleProfileNav(): void {
    setView('profile');
    focusCaseContent();
  }

  function handleStatusNav(): void {
    setView('status');
    focusCaseContent();
  }

  function handlePhoneSecondary(): void {
    if (user?.role === 'client_viewer') {
      handleAgentsNav();
      return;
    }
    handleCasesNav();
    if (isAgent) jumpToCaseSection('review');
  }

  function handlePhoneNew(): void {
    if (user?.role === 'client_viewer') {
      setShowCaseForm(true);
      document.getElementById('new-case-toggle')?.scrollIntoView({ block: 'center' });
      return;
    }
    handleCasesNav();
  }

  async function handleCheckedIn(): Promise<void> {
    if (!token || !detail) return;
    const updated = await api.getShipment(token, detail.id);
    setDetail(updated);
    setCaseRefreshKey((value) => value + 1);
  }

  function handleAppointed(_result: AppointmentResult): void {
    if (sampleRole) {
      setAppointmentNotice(
        'Agent appointed in the sample workspace. The case now shows the assignment.',
      );
      void refreshCase();
      return;
    }
    // The live access token still carries the importer's old tenant claim.
    // Signing out forces a fresh login so the case is visible in the agency tenant.
    handleSignOut();
    setAppointmentNotice('Agent appointed. Sign in again to continue in the agency workspace.');
  }

  const caseSections = (
    <>
      {token && user && shipments.length === 0 && !busy && (
        <StatePanel
          variant="empty"
          title="No cases are assigned to this account yet"
          message={
            user.role === 'client_viewer'
              ? 'Open a new case to start the manual workflow.'
              : 'Ask your agency to assign a case, or refresh the list.'
          }
          action={
            <Button variant="primary" onClick={() => void refreshCase(false)}>
              Refresh cases
            </Button>
          }
        />
      )}

      {token && user && user.role !== 'driver' && (
        <NotificationStatus key={`notifications-${caseRefreshKey}`} token={token} />
      )}

      {token && user && user.role !== 'driver' && <RegistryGuidance token={token} />}

      {token && user && detail && user.role !== 'driver' && (
        <div id="case-payments" className="case-section-target" tabIndex={-1}>
          <PaymentCapture
            key={`payments-${caseRefreshKey}`}
            token={token}
            canRecord={STAFF_ROLES.includes(user.role)}
            shipmentId={detail.id}
          />
        </div>
      )}

      {token && user && shipments.length > 0 && (
        <>
          {isAgent && token && (
            <div id="case-review" className="case-section-target" tabIndex={-1}>
              <AgentReviews
                key={`reviews-${caseRefreshKey}`}
                token={token}
                shipments={shipments}
                onChanged={() => refreshCase(false)}
              />
            </div>
          )}

          {detail && (
            <>
              <section aria-labelledby="case-heading" className="card">
                <h2 id="case-heading">Case file</h2>
                <dl className="case">
                  <dt>Reference</dt>
                  <dd data-testid="case-reference">{detail.reference}</dd>
                  <dt>Client</dt>
                  <dd data-testid="case-client">{detail.clientName}</dd>
                  <dt>Route</dt>
                  <dd data-testid="case-route">
                    {detail.origin && detail.destination
                      ? `${detail.origin} → ${detail.destination}`
                      : 'Route not recorded'}
                  </dd>
                  <dt>Goods</dt>
                  <dd data-testid="case-goods">{goodsSummary(detail.consignment)}</dd>
                  <dt>Current stage</dt>
                  <dd data-testid="case-stage">{SHIPMENT_STATUS_LABELS[detail.stage]}</dd>
                </dl>
                {detail.holdReason && (
                  <p className="hold" data-testid="case-hold">
                    On hold: {detail.holdReason}
                  </p>
                )}
              </section>

              {isAgent && (
                <div id="case-stage" className="case-section-target" tabIndex={-1}>
                  <StageAction
                    key={`stage-${caseRefreshKey}`}
                    token={token}
                    shipment={detail}
                    canUpdate={STAFF_ROLES.includes(user?.role ?? '')}
                    onUpdated={() => refreshCase(false)}
                  />
                </div>
              )}

              {user?.role === 'driver' && (
                <DriverCheckIn token={token} shipment={detail} onCheckedIn={handleCheckedIn} />
              )}

              {user?.role === 'client_viewer' && (
                <CaseStatus key={`status-${caseRefreshKey}`} token={token} caseId={detail.id} />
              )}

              {user?.role === 'client_viewer' && (
                <div id="case-review" className="case-section-target" tabIndex={-1}>
                  <ImporterReviewDecision
                    key={`decision-${caseRefreshKey}`}
                    token={token}
                    caseId={detail.id}
                    onChanged={() => refreshCase(false)}
                  />
                </div>
              )}

              {user?.role === 'client_viewer' && (
                <ValuationQuery
                  key={`valuation-${caseRefreshKey}`}
                  token={token}
                  caseId={detail.id}
                />
              )}

              {user?.role === 'client_viewer' && (
                <ComplianceAssistant token={token} caseId={detail.id} />
              )}

              {user?.role === 'client_viewer' && !detail.assignedAgentId && view !== 'agents' && (
                <AgentDirectory token={token} caseId={detail.id} onAppointed={handleAppointed} />
              )}

              {user?.role === 'client_viewer' && (
                <div id="case-documents" className="case-section-target" tabIndex={-1}>
                  <Checklist token={token} caseId={detail.id} />
                </div>
              )}

              <section aria-labelledby="timeline-heading" className="card">
                <span className="eyebrow">Audit trail</span>
                <h2 id="timeline-heading">Stage history</h2>
                <p className="hint">
                  Read-only timeline from the shipment event log. Manual agency records; not a ZRA
                  status feed.
                </p>
                {detail.events.length === 0 ? (
                  <p className="empty">No stage changes recorded yet.</p>
                ) : (
                  <ol className="timeline">
                    {detail.events.map((event) => (
                      <li key={event.id} className="timeline__item">
                        <span className="timeline__stage">
                          {SHIPMENT_STATUS_LABELS[event.toStage]}
                        </span>
                        <span className="timeline__meta">
                          {new Date(event.createdAt).toLocaleString()} ·{' '}
                          {event.actorUserId ? `by ${event.actorUserId.slice(0, 8)}` : 'by system'}
                        </span>
                        {event.note && <p className="timeline__note">{event.note}</p>}
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </>
          )}
        </>
      )}
    </>
  );

  const recentActivity = (detail?.events ?? []).map((event) => ({
    label: SHIPMENT_STATUS_LABELS[event.toStage],
    meta: `${new Date(event.createdAt).toLocaleString()} · manual record`,
  }));

  const staffHome = token && user && (
    <RoleHome
      eyebrow={user.role === 'platform_admin' ? 'Platform workspace' : 'Agency workspace'}
      heading={user.role === 'platform_admin' ? 'Operations overview' : 'Your workspace'}
      description="Manual case records, reviews and stage history for this account."
      tiles={[
        {
          label: 'Cases',
          value: String(shipments.length),
          hint: 'Available to this account',
          onClick: handleCasesNav,
        },
        {
          label: 'Stage records',
          value: String(detail?.events.length ?? 0),
          hint: 'In the selected case',
          onClick: () => {
            handleCasesNav();
            focusCaseContent();
          },
        },
        {
          label: 'Review drafts',
          value: 'Open',
          hint: 'In the case file',
          onClick: () => {
            handleCasesNav();
            jumpToCaseSection('review');
          },
        },
      ]}
      activity={recentActivity}
      actions={[
        { label: 'Open case queue', onClick: handleCasesNav, primary: true },
        {
          label: 'Review drafts',
          onClick: () => {
            handleCasesNav();
            jumpToCaseSection('review');
          },
        },
        { label: 'Status and limits', onClick: handleStatusNav },
      ]}
    >
      {user.role !== 'platform_admin' && (
        <section className="card needs-action" aria-labelledby="needs-action-heading">
          <span className="eyebrow">Needs your action</span>
          <h2 id="needs-action-heading">{actionText}</h2>
          <Button
            variant="primary"
            onClick={() => {
              handleCasesNav();
              jumpToCaseSection('review');
            }}
          >
            Open review
          </Button>
        </section>
      )}
    </RoleHome>
  );

  const driverHome = token && user && (
    <RoleHome
      eyebrow="Driver workspace"
      heading="Your delivery"
      description="One assigned case and one manual check-in. No ZRA status feed."
      tiles={[]}
      activity={[]}
      actions={[{ label: 'Open case file', onClick: handleCasesNav, primary: true }]}
    >
      <div className="checkin-card" data-testid="checkin-card">
        {detail ? (
          <DriverCheckIn token={token} shipment={detail} onCheckedIn={handleCheckedIn} />
        ) : (
          <StatePanel variant="loading" />
        )}
      </div>
    </RoleHome>
  );

  return (
    <main className={shellClassName}>
      <a className="skip-link" href="#case-content">
        Skip to case details
      </a>
      <header className="shell__header">
        <div className="app-brand">
          <span className="app-mark" aria-hidden="true">
            Z
          </span>
          <h1 className="app-brand__name">Z Clear</h1>
        </div>

        {user && (
          <span className="role-badge" data-testid="role-badge">
            {ROLE_LABELS[user.role] ?? user.role}
          </span>
        )}

        {user && (
          <CaseSwitcher
            cases={shipments.map((item) => ({
              id: item.id,
              reference: item.reference,
              stageLabel: SHIPMENT_STATUS_LABELS[item.stage],
            }))}
            activeId={current?.id ?? null}
            onSelect={setSelectedId}
          />
        )}
        {user && <ModePills isSample={Boolean(sampleRole)} />}

        {sampleRole && user && (
          <div className="sample-toolbar" data-testid="sample-toolbar">
            <span className="sample-badge">Sample data</span>
            <label className="sr-only" htmlFor="sample-role">
              Switch sample role
            </label>
            <select
              id="sample-role"
              value={sampleRole}
              onChange={(event) => void handleSampleLogin(event.target.value as SampleRole, false)}
            >
              {SAMPLE_ROLES.map((role) => (
                <option key={role} value={role}>
                  {SAMPLE_ROLE_LABELS[role]}
                </option>
              ))}
            </select>
            <button type="button" onClick={() => void handleSampleReset()}>
              Reset sample data
            </button>
          </div>
        )}

        <div className="shell__actions">
          {user && (
            <details className="header-menu">
              <summary aria-label="Open account menu">
                <UserCircle size={20} aria-hidden="true" /> Account
              </summary>
              <div className="header-menu__panel">
                <ThemeSwitcher compact />
                <button type="button" onClick={handleHomeNav}>
                  Home
                </button>
                <button type="button" onClick={handleStatusNav}>
                  Status and limits
                </button>
                <button type="button" onClick={handleSignOut}>
                  Sign out
                </button>
              </div>
            </details>
          )}
        </div>
      </header>

      <div className="shell__body">
        {token && user && !phoneLayout && (
          <ShellChrome
            view={view}
            onHome={handleHomeNav}
            onCases={handleCasesNav}
            onProfile={handleProfileNav}
          />
        )}
        <div className="shell__content">
          {token && user && <PrototypeBanner />}

          {error && (
            <p className="alert" role="alert">
              {error}
            </p>
          )}

          {appointmentNotice && (
            <p className="hint" data-testid="appointment-notice">
              {appointmentNotice}
            </p>
          )}

          {!token && (
            <section className="login-panel" aria-label="Sign in to Z Clear">
              <div className="card login-panel__form">
                <h2 id="signin-heading">Sign in</h2>
                <form className="login" onSubmit={(event) => void handleLogin(event)}>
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
                <p className="hint">
                  Credentials are issued by your demo facilitator, not stored in the app.
                </p>
              </div>
              <aside className="card login-panel__guide" aria-labelledby="login-guide-heading">
                <h2 id="login-guide-heading">Four demo roles</h2>
                <p>Tap a role to open its sample workspace. Each role sees only its own work.</p>
                <ul className="login-panel__roles">
                  {GUIDE_ROLES.map(({ role, description }) => (
                    <li key={role}>
                      <Button
                        variant="secondary"
                        className="login-panel__role-card"
                        data-testid={`guide-login-${role}`}
                        disabled={busy}
                        onClick={() => void handleSampleLogin(role)}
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
                        onClick={() => void handleSampleLogin(role)}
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
                  Seeded-account credentials come from your facilitator. Customs assessment and
                  release still happen in ASYCUDA World.
                </p>
              </aside>
            </section>
          )}

          {token && busy && <p className="hint">Loading case file…</p>}

          {token &&
            user?.role === 'client_viewer' &&
            current &&
            (view === 'home' || view === 'agents') && (
              <ImporterHome
                reference={current.reference}
                clientName={current.clientName}
                stage={current.stage}
                updatedLabel={updatedLabel}
                actionText={actionText}
                recentCases={recentCases}
                onOpenCase={() => setSheetOpen(true)}
                onSelectCase={(id) => setSelectedId(id)}
                onNewCase={() => {
                  setShowCaseForm(true);
                  document.getElementById('new-case-toggle')?.scrollIntoView({ block: 'center' });
                }}
                onAgents={handleAgentsNav}
                onProfile={handleProfileNav}
                view={view === 'agents' ? 'agents' : 'home'}
                onHome={handleHomeNav}
                hideNavigation
              >
                {view === 'agents' &&
                  (detail && !detail.assignedAgentId ? (
                    <AgentDirectory
                      token={token}
                      caseId={detail.id}
                      onAppointed={handleAppointed}
                    />
                  ) : (
                    <p className="empty">
                      {detail?.assignedAgentId
                        ? 'An agent is already assigned to this case.'
                        : 'Loading available agencies…'}
                    </p>
                  ))}
              </ImporterHome>
            )}

          {token && user?.role === 'client_viewer' && view !== 'profile' && view !== 'status' && (
            <section aria-labelledby="new-case-toggle" className="case-form-disclosure">
              <button
                id="new-case-toggle"
                type="button"
                onClick={() => setShowCaseForm((value) => !value)}
              >
                {showCaseForm ? 'Cancel' : 'Open a new case'}
              </button>
              {showCaseForm && <CaseForm token={token} onCreated={handleCaseCreated} />}
            </section>
          )}

          {token && user && view === 'profile' && (
            <ProfilePanel
              email={user.email}
              roleLabel={ROLE_LABELS[user.role] ?? user.role}
              onSignOut={handleSignOut}
              onStatusLimits={handleStatusNav}
            />
          )}

          {token && user && view === 'status' && (
            <StatusAndLimits onOpenLoyalty={() => setLoyaltyOpen(true)} onSignOut={handleSignOut} />
          )}

          <div id="case-content" tabIndex={-1}>
            {token &&
              user &&
              view === 'home' &&
              user.role !== 'client_viewer' &&
              user.role !== 'driver' &&
              staffHome}
            {token && user && view === 'home' && user.role === 'driver' && driverHome}
            {token && user && view === 'cases' && isAgent && (
              <AgentWorkspace
                cases={shipments.map((item) => ({
                  id: item.id,
                  reference: item.reference,
                  stage: item.stage,
                }))}
                activeId={selectedId}
                onSelect={setSelectedId}
                hideSidebar
              >
                {caseSections}
              </AgentWorkspace>
            )}
            {token &&
              user &&
              ((view === 'cases' && !isAgent) ||
                (view === 'home' && user.role === 'client_viewer')) &&
              caseSections}
          </div>

          {token && detail && sheetOpen && (
            <CaseSheet
              open={sheetOpen}
              onClose={() => setSheetOpen(false)}
              reference={detail.reference}
              route={
                detail.origin && detail.destination
                  ? `${detail.origin} → ${detail.destination}`
                  : 'Route not recorded'
              }
              stage={detail.stage}
              documentsReady={0}
              documentsTotal={0}
              availableSections={
                user?.role === 'client_viewer'
                  ? ['documents', 'review', 'payments']
                  : ['review', 'payments']
              }
              onJump={jumpToCaseSection}
            >
              <p className="hint">
                This case is recorded at {SHIPMENT_STATUS_LABELS[detail.stage]}. Sections below
                carry the current case file, review and payment details.
              </p>
              <p className="provenance">Manual agency record · not submitted to ZRA by this app.</p>
            </CaseSheet>
          )}

          {token && user && loyaltyOpen && (
            <LoyaltyPanel
              open={loyaltyOpen}
              onClose={() => setLoyaltyOpen(false)}
              token={token}
              role={user.role}
              isSample={Boolean(sampleRole)}
            />
          )}

          <section aria-labelledby="mockups-heading" className="mock-disclosure">
            <h2 id="mockups-heading" className="sr-only">
              Workflow mock screens
            </h2>
            <button type="button" onClick={() => setShowMockups((value) => !value)}>
              {showMockups ? 'Hide' : 'Show'} importer workflow mock screens
            </button>
            {showMockups ? <Mockups /> : null}
          </section>
        </div>
      </div>

      {token && user && phoneLayout && (
        <BottomNav
          view={
            view === 'cases' ? 'cases' : view === 'profile' || view === 'status' ? 'profile' : view
          }
          secondaryLabel={
            user.role === 'client_viewer' ? 'Agents' : isAgent ? 'Reviews' : 'Case file'
          }
          secondaryIcon={
            user.role === 'client_viewer' ? (
              <UsersThree size={24} aria-hidden="true" />
            ) : (
              <Cards size={24} aria-hidden="true" />
            )
          }
          newLabel={
            user.role === 'client_viewer' ? 'New case' : isAgent ? 'Case queue' : 'Case file'
          }
          onHome={handleHomeNav}
          onCases={handleCasesNav}
          onNew={user.role === 'driver' ? handleCasesNav : handlePhoneNew}
          onSecondary={handlePhoneSecondary}
          onProfile={handleProfileNav}
        />
      )}
    </main>
  );
}
