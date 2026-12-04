import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  nextCaseAction,
  type NextAction,
  type NextActionAudience,
  type NextActionTarget,
} from '@zclear/shared';
import {
  SAMPLE_ROLE_LABELS,
  api,
  messageOf,
  sampleRoleFromToken,
  type AppointmentResult,
  type LoginResponse,
  type SampleRole,
  type ShipmentDetail,
  type ShipmentSummary,
  type UserProfile,
} from '../api';
import { TOKEN_KEY } from '../session';

export const ROLE_LABELS: Record<string, string> = {
  agency_owner: 'Agency owner',
  agent_staff: 'Clearing agent',
  client_viewer: 'Importer / client',
  platform_admin: 'Platform admin',
  driver: 'Driver',
};

export const STAFF_ROLES: readonly string[] = ['agency_owner', 'agent_staff', 'platform_admin'];
export const ADMIN_ROLES: readonly string[] = ['platform_admin'];
export const IMPORTER_ROLES: readonly string[] = ['client_viewer'];
export const DRIVER_ROLES: readonly string[] = ['driver'];

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

export function audienceForRole(role: string | undefined): NextActionAudience {
  if (role === 'client_viewer') return 'importer';
  if (role === 'driver') return 'driver';
  if (role === 'platform_admin') return 'admin';
  return 'agent';
}

interface WorkspaceValue {
  token: string;
  user: UserProfile | null;
  shipments: ShipmentSummary[];
  detail: ShipmentDetail | null;
  current: ShipmentSummary | null;
  error: string | null;
  busy: boolean;
  loading: boolean;
  sampleRole: SampleRole | null;
  /** Role whose shipment list is currently loaded; null while a switch loads. */
  dataRole: string | null;
  appointmentNotice: string | null;
  caseRefreshKey: number;
  demoToolsOpen: boolean;
  setDemoToolsOpen: (open: boolean) => void;
  demoGuideOpen: boolean;
  startDemoGuide: () => Promise<void>;
  closeDemoGuide: () => void;
  login: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  loginSample: (role: SampleRole, reset?: boolean) => Promise<LoginResponse | null>;
  signOut: () => void;
  resetSample: () => Promise<void>;
  refreshCase: (remount?: boolean) => Promise<void>;
  createCase: (shipment: ShipmentSummary) => void;
  selectCase: (id: string) => void;
  openTarget: (target: NextActionTarget) => void;
  actionFor: (item: ShipmentSummary) => NextAction;
  handleCheckedIn: () => Promise<void>;
  handleAppointed: (result: AppointmentResult) => void;
  dismissAppointmentNotice: () => void;
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

function caseLink(id: string, tab = 'overview'): string {
  return `/cases/${id}/${tab}`;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  // useNavigate changes identity when the hash route changes. Keeping it in a
  // ref stops the session-load effect from running again on every navigation
  // and resetting the selected case after a deep link.
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const location = useLocation();
  const [token, setToken] = useState<string>(() => sessionStorage.getItem(TOKEN_KEY) ?? '');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [shipments, setShipments] = useState<ShipmentSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ShipmentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(token));
  const [appointmentNotice, setAppointmentNotice] = useState<string | null>(null);
  const [caseRefreshKey, setCaseRefreshKey] = useState(0);
  const [demoToolsOpen, setDemoToolsOpen] = useState(false);
  const [demoGuideOpen, setDemoGuideOpen] = useState(false);
  const [dataRole, setDataRole] = useState<string | null>(null);
  const createdCaseRef = useRef(false);
  const openFirstRoleRef = useRef<string | null>(null);

  const sampleRole = sampleRoleFromToken(token);
  const current = shipments.find((item) => item.id === selectedId) ?? shipments[0] ?? null;

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    // Sample-role changes already update the user synchronously; keep the
    // guided-demo shell mounted while the local sample data refreshes.
    setLoading(!sampleRoleFromToken(token));
    void (async () => {
      try {
        const [profile, list] = await Promise.all([api.me(token), api.listShipments(token)]);
        if (cancelled) return;
        setUser(profile);
        if (!createdCaseRef.current) {
          setShipments(list);
          // A driver has no case id in /check-in, but still needs the assigned
          // case file for the manual form. Other roles keep the URL authoritative,
          // including on a fresh deep link or reload.
          const deepLinkId = /^#\/cases\/([^/]+)/.exec(window.location.hash)?.[1] ?? null;
          setSelectedId(profile.role === 'driver' ? (list[0]?.id ?? null) : deepLinkId);
        }
        setDataRole(profile.role);
        setError(null);
        if (openFirstRoleRef.current) {
          const role = openFirstRoleRef.current;
          openFirstRoleRef.current = null;
          if (role === 'driver') {
            navigateRef.current('/check-in', { replace: true });
          } else {
            navigateRef.current(list[0] ? caseLink(list[0].id) : '/cases', { replace: true });
          }
        }
      } catch (cause) {
        if (cancelled) return;
        sessionStorage.removeItem(TOKEN_KEY);
        setToken('');
        setUser(null);
        setShipments([]);
        setSelectedId(null);
        setDetail(null);
        setDataRole(null);
        setDemoToolsOpen(false);
        setDemoGuideOpen(false);
        setError(
          `${messageOf(cause)}. Session cleared — sign in again or open the sample workspace.`,
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // The URL is the source of truth for the selected case. Deep links, reloads
  // and browser history all land here before any detail request is made.
  useEffect(() => {
    const match = /^\/cases\/([^/]+)/.exec(location.pathname);
    const id = match?.[1];
    if (id && id !== selectedId) setSelectedId(id);
  }, [location.pathname, selectedId]);

  useEffect(() => {
    // Wait for the session probe to confirm the token. A deep link arrives
    // before `/auth/me` resolves, so fetching the case first would fire a
    // guaranteed 401 with an expired token and race the session-clear error.
    if (!token || !user || !selectedId) {
      setDetail(null);
      return;
    }
    // A deep link or queue row can switch cases while an older detail is still
    // loaded. Do not let the previous reference/findings render under the new URL.
    setDetail(null);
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
  }, [token, user, selectedId]);

  const login = useCallback(async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '');
    const password = String(form.get('password') ?? '');
    setBusy(true);
    setError(null);
    createdCaseRef.current = false;
    openFirstRoleRef.current = null;
    try {
      const result = await api.login(email, password);
      sessionStorage.setItem(TOKEN_KEY, result.accessToken);
      openFirstRoleRef.current = result.user.role;
      setToken(result.accessToken);
      setUser(result.user);
      setAppointmentNotice(null);
      setDemoToolsOpen(false);
    } catch (cause) {
      openFirstRoleRef.current = null;
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }, []);

  const loginSample = useCallback(
    async (role: SampleRole, reset = true): Promise<LoginResponse | null> => {
      setBusy(true);
      setError(null);
      createdCaseRef.current = false;
      openFirstRoleRef.current = null;
      try {
        if (reset) await api.resetSample();
        const result = await api.loginSample(role);
        const previousToken = sessionStorage.getItem(TOKEN_KEY);
        sessionStorage.setItem(TOKEN_KEY, result.accessToken);
        if (previousToken !== result.accessToken) setDataRole(null);
        openFirstRoleRef.current = reset ? result.user.role : null;
        setToken(result.accessToken);
        setUser(result.user);
        setSelectedId(null);
        setDetail(null);
        setAppointmentNotice(null);
        setDemoToolsOpen(false);
        return result;
      } catch (cause) {
        openFirstRoleRef.current = null;
        setError(messageOf(cause));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const signOut = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    createdCaseRef.current = false;
    openFirstRoleRef.current = null;
    setToken('');
    setUser(null);
    setShipments([]);
    setSelectedId(null);
    setDetail(null);
    setDataRole(null);
    setError(null);
    setDemoToolsOpen(false);
    setDemoGuideOpen(false);
    setCaseRefreshKey((value) => value + 1);
    navigate('/', { replace: true });
  }, [navigate]);

  const refreshCase = useCallback(
    async (remount = true): Promise<void> => {
      if (!token) return;
      const list = await api.listShipments(token);
      const nextId = selectedId ?? list[0]?.id ?? null;
      const nextDetail = nextId ? await api.getShipment(token, nextId) : null;
      setShipments(list);
      setDetail(nextDetail);
      if (remount) setCaseRefreshKey((value) => value + 1);
    },
    [selectedId, token],
  );

  const resetSample = useCallback(async (): Promise<void> => {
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
  }, [refreshCase, sampleRole]);

  const startDemoGuide = useCallback(async (): Promise<void> => {
    const result = await loginSample('client_viewer', true);
    if (result) setDemoGuideOpen(true);
  }, [loginSample]);

  const closeDemoGuide = useCallback((): void => {
    setDemoGuideOpen(false);
  }, []);

  const createCase = useCallback(
    (shipment: ShipmentSummary): void => {
      createdCaseRef.current = true;
      setShipments((cases) => [shipment, ...cases]);
      setSelectedId(shipment.id);
      setError(null);
      setCaseRefreshKey((value) => value + 1);
      navigate(caseLink(shipment.id));
    },
    [navigate],
  );

  const selectCase = useCallback(
    (id: string) => {
      navigate(caseLink(id));
    },
    [navigate],
  );

  const openTarget = useCallback(
    (target: NextActionTarget) => {
      const id = current?.id;
      if (target === 'agents') {
        navigate('/agents');
        return;
      }
      if (target === 'check-in') {
        navigate('/check-in');
        return;
      }
      const tab = target.replace('case-', '');
      navigate(id ? caseLink(id, tab) : '/cases');
    },
    [current?.id, navigate],
  );

  const actionFor = useCallback(
    (item: ShipmentSummary): NextAction => {
      const audience = audienceForRole(user?.role);
      return nextCaseAction({
        audience,
        stage: item.stage,
        holdReason: item.holdReason,
        assignedAgentId: item.assignedAgentId,
        documentsComplete: item.stage !== 'docs_received',
        reviewWaiting:
          STAFF_ROLES.includes(user?.role ?? '') &&
          (item.stage === 'docs_received' || item.stage === 'submitted'),
        paymentOutstanding: item.stage === 'duty_paid',
      });
    },
    [user?.role],
  );

  const handleCheckedIn = useCallback(async (): Promise<void> => {
    if (!token || !detail) return;
    const updated = await api.getShipment(token, detail.id);
    setDetail(updated);
    setCaseRefreshKey((value) => value + 1);
  }, [detail, token]);

  const handleAppointed = useCallback(
    (_result: AppointmentResult): void => {
      if (sampleRole) {
        setAppointmentNotice(
          'Agent appointed in the sample workspace. The case now shows the assignment.',
        );
        void refreshCase();
        if (current) navigate(caseLink(current.id, 'documents'));
        return;
      }
      // The live access token still carries the importer's old tenant claim.
      // Signing out forces a fresh login so the case is visible in the agency tenant.
      signOut();
      setAppointmentNotice('Agent appointed. Sign in again to continue in the agency workspace.');
    },
    [current, navigate, refreshCase, sampleRole, signOut],
  );

  const value = useMemo<WorkspaceValue>(
    () => ({
      token,
      user,
      shipments,
      detail,
      current,
      error,
      busy,
      loading,
      sampleRole,
      dataRole,
      appointmentNotice,
      caseRefreshKey,
      demoToolsOpen,
      setDemoToolsOpen,
      demoGuideOpen,
      startDemoGuide,
      closeDemoGuide,
      login,
      loginSample,
      signOut,
      resetSample,
      refreshCase,
      createCase,
      selectCase,
      openTarget,
      actionFor,
      handleCheckedIn,
      handleAppointed,
      dismissAppointmentNotice: () => setAppointmentNotice(null),
    }),
    [
      actionFor,
      appointmentNotice,
      busy,
      caseRefreshKey,
      closeDemoGuide,
      createCase,
      current,
      dataRole,
      demoGuideOpen,
      demoToolsOpen,
      detail,
      error,
      handleAppointed,
      handleCheckedIn,
      loading,
      login,
      loginSample,
      openTarget,
      refreshCase,
      resetSample,
      sampleRole,
      selectCase,
      shipments,
      signOut,
      startDemoGuide,
      token,
      user,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceValue {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return value;
}

export function roleNames(roles: readonly string[]): string[] {
  return roles.map(roleLabel);
}

export { caseLink, SAMPLE_ROLE_LABELS };
