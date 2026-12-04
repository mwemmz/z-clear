import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { PROGRAM_NOT_CONFIGURED_NOTICE } from '@zclear/shared';
import { App } from './App';
import { COPILOT_HONESTY_LABEL, copilotPrompt } from './demo/copilot/copilotContent';
import { resetSampleWorkspace } from './simulation';
import { updatedLabelFor } from './updatedLabel';

const summary = {
  id: 's1',
  reference: 'ZC-1001',
  clientName: 'Example Imports Ltd',
  clientContact: null,
  type: 'import',
  stage: 'duty_paid',
  holdReason: null,
  origin: 'Dar es Salaam',
  destination: 'Lusaka',
  consignment: { goods: 'Maize', quantity: '40 bags' },
  assignedAgentId: null,
  createdAt: '2026-11-20T08:00:00.000Z',
  updatedAt: '2026-11-21T08:00:00.000Z',
};

const detail = {
  ...summary,
  events: [
    {
      id: 'e1',
      fromStage: 'docs_received',
      toStage: 'submitted',
      note: 'Draft sent',
      source: 'api',
      actorUserId: 'u1',
      createdAt: '2026-11-20T09:00:00.000Z',
    },
  ],
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function stubApi(
  overrides: {
    role?: string;
    loginStatus?: number;
    loginMessage?: string;
    assignedAgentId?: string | null;
    invoices?: Array<Record<string, unknown>>;
    staleReview?: boolean;
    staleLatestReview?: boolean;
    reviewFindings?: Array<Record<string, unknown>>;
    approvedReview?: boolean;
    shipments?: Array<Record<string, unknown>>;
    requirements?: Array<Record<string, unknown>>;
  } = {},
) {
  const user = {
    id: 'u1',
    tenantId: 't1',
    email: 'agent@example.com',
    role: overrides.role ?? 'agent_staff',
  };
  const shipment = { ...summary, assignedAgentId: overrides.assignedAgentId ?? null };
  const shipments = overrides.shipments ?? [shipment];
  let queryPosted = false;
  let checkInPosted = false;
  let paymentPosted: { amountMinor: number; method: string; paidOn: string } | null = null;
  const requirements = overrides.requirements ?? [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/api/v1/auth/login')) {
      return overrides.loginStatus
        ? jsonResponse(
            { error: { message: overrides.loginMessage ?? 'Invalid credentials' } },
            overrides.loginStatus,
          )
        : jsonResponse({ accessToken: 'demo-token', user });
    }
    if (url.endsWith('/api/v1/auth/me')) return jsonResponse(user);
    if (url.endsWith('/api/v1/shipments?limit=50')) return jsonResponse(shipments);
    if (url.endsWith('/api/v1/shipments/s1/check-in') && init?.method === 'POST') {
      checkInPosted = true;
      const body = JSON.parse(String(init.body ?? '{}')) as { borderPost: string; note?: string };
      return jsonResponse({
        id: 'e2',
        fromStage: summary.stage,
        toStage: summary.stage,
        note: `Border check-in at ${body.borderPost}`,
        source: 'driver',
        actorUserId: 'u1',
        createdAt: '2026-11-27T10:30:00.000Z',
      });
    }
    const detailMatch = /\/api\/v1\/shipments\/([^/?]+)$/.exec(url);
    if (detailMatch) {
      const id = detailMatch[1];
      const found = shipments.find((item) => item.id === id);
      if (!found) return jsonResponse({ error: { message: 'Case not found' } }, 404);
      const assignedAgentId =
        (found as { assignedAgentId?: string | null }).assignedAgentId ?? null;
      return jsonResponse({
        ...detail,
        ...found,
        assignedAgentId,
        events:
          id === 's1' && checkInPosted
            ? [
                ...detail.events,
                {
                  id: 'e2',
                  fromStage: summary.stage,
                  toStage: summary.stage,
                  note: 'Border check-in at Kasumbalesa',
                  source: 'driver',
                  actorUserId: 'u1',
                  createdAt: '2026-11-27T10:30:00.000Z',
                },
              ]
            : detail.events,
      });
    }
    if (url.includes('/api/v1/reviews?')) {
      return jsonResponse([
        {
          id: 'r1',
          shipmentId: 's1',
          revision: 3,
          state: overrides.approvedReview === true ? 'approved' : 'in_review',
          message: 'Please confirm the shipment details.',
          query: null,
          wording: null,
          wordingSource: 'fixed',
          sentAt: '2026-11-27T09:00:00.000Z',
          queriedAt: null,
          approvedAt: overrides.approvedReview === true ? '2026-11-27T09:05:00.000Z' : null,
          approvedBy: overrides.approvedReview === true ? 'staff@example.com' : null,
          isStale: overrides.staleReview === true,
          allowedActions:
            overrides.approvedReview === true
              ? []
              : overrides.staleReview === true
                ? ['query']
                : ['query', 'approve'],
          draftFindings: overrides.reviewFindings ?? [],
          createdAt: '2026-11-27T09:00:00.000Z',
          updatedAt: '2026-11-27T09:00:00.000Z',
        },
        {
          id: 'r2',
          shipmentId: 's1',
          revision: 4,
          state: overrides.staleLatestReview === true ? 'in_review' : 'queried',
          message: 'Corrected details.',
          query: overrides.staleLatestReview === true ? null : 'Is the destination still Lusaka?',
          wording: null,
          wordingSource: 'fixed',
          sentAt: '2026-11-27T10:00:00.000Z',
          queriedAt: '2026-11-27T10:10:00.000Z',
          approvedAt: null,
          approvedBy: null,
          isStale: overrides.staleLatestReview === true,
          allowedActions: overrides.staleLatestReview === true ? ['query'] : ['send'],
          draftFindings: [],
          createdAt: '2026-11-27T10:00:00.000Z',
          updatedAt: '2026-11-27T10:10:00.000Z',
        },
      ]);
    }
    if (url.endsWith('/api/v1/notifications?limit=50')) {
      return jsonResponse([
        {
          id: 'n1',
          eventType: 'review.sent',
          entityType: 'importer_review',
          entityId: 'r1',
          channel: 'sms_mock',
          status: 'skipped',
          detail: 'SMS mock: interface only, nothing sent',
          subject: 'Review ready for shipment s1',
          createdAt: '2026-11-27T09:00:00.000Z',
        },
      ]);
    }
    if (url.endsWith('/api/v1/invoices/i1/payments') && init?.method === 'POST') {
      const body = JSON.parse(String(init.body ?? '{}')) as {
        amountMinor: number;
        method: string;
        paidOn: string;
      };
      paymentPosted = body;
      return jsonResponse({
        id: 'i1',
        shipmentId: 's1',
        number: 'INV-0001',
        status: 'paid',
        currency: 'ZMW',
        subtotalMinor: 60_000,
        vatRateBp: 0,
        taxMinor: 0,
        totalMinor: 60_000,
        amountPaidMinor: 60_000,
        balanceMinor: 0,
        notes: 'Synthetic demo: agency clearance service fee only.',
        vatVerificationStatus: 'NEEDS_VERIFICATION',
        vatRateSourceCitation: null,
        issuedAt: '2026-11-27T08:00:00.000Z',
        lines: [],
        payments: [],
      });
    }
    if (url.endsWith('/api/v1/invoices?limit=50')) {
      return jsonResponse([
        {
          id: 'i1',
          shipmentId: 's1',
          number: 'INV-0001',
          status: paymentPosted ? 'paid' : 'issued',
          currency: 'ZMW',
          subtotalMinor: 60_000,
          vatRateBp: 0,
          taxMinor: 0,
          totalMinor: 60_000,
          amountPaidMinor: paymentPosted ? 60_000 : 0,
          balanceMinor: paymentPosted ? 0 : 60_000,
          notes:
            'Synthetic demo: agency clearance service fee only. Not a ZRA assessment; no duty or VAT included.',
          vatVerificationStatus: 'NEEDS_VERIFICATION',
          vatRateSourceCitation: null,
          issuedAt: '2026-11-27T08:00:00.000Z',
          lines: [
            {
              chargeType: 'agency_fee',
              description: 'Agency clearance service fee (synthetic)',
              lineAmountMinor: 60_000,
            },
          ],
          payments: [],
        },
        ...(overrides.invoices ?? []),
      ]);
    }
    if (url === '/api/v1/requirements' && init?.method === 'POST') {
      const body = JSON.parse(String(init.body ?? '{}')) as Record<string, unknown>;
      const created = {
        id: 'r1',
        ...body,
        caseKind: body.caseKind ?? null,
        isActive: true,
        sourceUrl: body.sourceUrl ?? null,
        effectiveDate: body.effectiveDate ?? null,
      };
      requirements.push(created);
      return jsonResponse(created, 201);
    }
    if (url === '/api/v1/requirements/r1' && init?.method === 'PATCH') {
      const body = JSON.parse(String(init.body ?? '{}')) as Record<string, unknown>;
      const found = requirements.find((item) => item.id === 'r1');
      if (found) Object.assign(found, body);
      return jsonResponse(found ?? { id: 'r1', ...body });
    }
    if (url === '/api/v1/requirements/r1' && init?.method === 'DELETE') {
      const index = requirements.findIndex((item) => item.id === 'r1');
      if (index >= 0) requirements.splice(index, 1);
      return jsonResponse({ ok: true });
    }
    if (url === '/api/v1/requirements' || url.startsWith('/api/v1/requirements?')) {
      return jsonResponse(requirements);
    }
    if (url.endsWith('/api/v1/guidance')) {
      return jsonResponse([
        {
          id: 'g1',
          stepKey: 'tpin_registration',
          title: 'TPIN registration',
          detail: 'Agency guidance only; confirm with ZRA.',
          sortOrder: 1,
          isActive: true,
          sourceUrl: null,
          effectiveDate: null,
          verificationStatus: 'NEEDS_VERIFICATION',
          isVerified: false,
        },
      ]);
    }
    if (url.endsWith('/api/v1/agent-profiles')) {
      return jsonResponse([
        {
          id: 'a1',
          userId: 'agent-1',
          agencyName: 'Copperbelt Clearing',
          location: 'Ndola',
          serviceArea: 'Copperbelt',
          languages: 'English, Bemba',
          licenceStatus: 'SIMULATED',
          licenceNotice: 'Simulated, pending ZRA API',
        },
      ]);
    }
    if (url.endsWith('/api/v1/appointments')) {
      return jsonResponse({ agencyTenantId: 't2', mustReauthenticate: true }, 201);
    }
    if (url.endsWith('/api/v1/cases/s1/valuation')) {
      return jsonResponse({
        caseId: 's1',
        recorded: {
          label: 'Value you recorded',
          description: 'Packaged maize flour',
          amountMinor: 32000000,
          currency: 'ZMW',
          formatted: 'K 320,000.00',
        },
        notice:
          'This is the value recorded on your case, not a customs assessment. Portlink does not decide customs value, assess duty or tax, or send anything to ZRA. Customs value is decided in ASYCUDA World.',
        review: {
          id: 'r1',
          revision: 1,
          state: queryPosted ? 'queried' : 'in_review',
          query: queryPosted ? 'The value does not match my records.' : null,
          allowedActions: queryPosted ? [] : ['query'],
        },
      });
    }
    if (url.endsWith('/api/v1/reviews/r1/query') && init?.method === 'POST') {
      queryPosted = true;
      return jsonResponse({
        id: 'r1',
        revision: 1,
        state: 'queried',
        query: 'The value does not match my records.',
      });
    }
    if (url.endsWith('/api/v1/compliance/assistant/s1')) {
      return jsonResponse({
        caseId: 's1',
        prompts: [
          {
            id: 'agency:proof_of_purchase',
            text: 'Confirm with your agency: Proof of purchase.',
            origin: 'agency_requirement',
            verificationStatus: 'NEEDS_VERIFICATION',
            sourceUrl: 'https://example.com/agency-note',
            effectiveDate: '2026-01-01',
          },
        ],
        wordingSource: 'fixed',
        notice:
          'These are questions to confirm with your agency, not legal advice or a ZRA requirement. Portlink does not decide what customs requires or assess any amount; declarations and decisions happen in ASYCUDA World.',
      });
    }
    if (url.endsWith('/api/v1/compliance/estimate') && init?.method === 'POST') {
      return jsonResponse({
        kind: 'refused',
        reason: 'no_verified_rule',
        notice:
          'Illustrative estimate only. Portlink does not assess duty, VAT or fees, decide customs value or file declarations. Customs amounts are decided in ASYCUDA World. Do not pay or file on this figure.',
      });
    }
    if (url.endsWith('/api/v1/cases/s1/status')) {
      return jsonResponse({
        caseId: 's1',
        answers: [
          {
            question: 'Where is my case?',
            answer: 'Duty paid. This is the latest stage your agency recorded.',
          },
          {
            question: 'What do I owe?',
            answer: 'No unpaid invoice balance is recorded.',
          },
        ],
        notice:
          'Stages are recorded by your agency. Customs steps happen in ASYCUDA World; Portlink does not assess duty or decide release.',
      });
    }
    if (url.endsWith('/api/v1/cases/s1/checklist')) {
      return jsonResponse({
        caseKind: 'goods',
        rules: [
          {
            docType: 'proof_of_purchase',
            label: 'Proof of purchase',
            isMandatory: true,
            sortOrder: 1,
            caseKind: null,
            sourceUrl: null,
            effectiveDate: null,
            verificationStatus: 'NEEDS_VERIFICATION',
            satisfied: false,
          },
        ],
        missingMandatory: ['proof_of_purchase'],
        hasUnverifiedRules: true,
        notice: 'This checklist is agency guidance.',
      });
    }
    const emptyProgram = {
      version: 0,
      verificationStatus: 'NEEDS_VERIFICATION',
      configuredAt: null,
      notice: PROGRAM_NOT_CONFIGURED_NOTICE,
    };
    if (url.endsWith('/api/v1/points/me')) {
      return jsonResponse({ program: emptyProgram, balance: null, ledger: [] });
    }
    if (url.endsWith('/api/v1/points/ledger?limit=50')) return jsonResponse([]);
    if (url.endsWith('/api/v1/referrals/me')) {
      return jsonResponse({ program: emptyProgram, records: [] });
    }
    return jsonResponse({ error: { message: 'Not found' } }, 404);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function signIn(): Promise<void> {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'agent@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  // The auth call and the follow-up profile/case load are asynchronous. Tests
  // must not race the shell by acting while the form is still submitting.
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Signing in…' })).not.toBeInTheDocument(),
  );
  await waitFor(() => {
    expect(
      screen.queryByRole('heading', { name: 'Portlink' }) ?? screen.queryByRole('alert'),
    ).toBeTruthy();
  });
}

/** jsdom has no layout engine; the shell asks this media query which bar to render. */
function setPhoneViewport(): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query.includes('max-width'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
      onchange: null,
    })),
  );
}

/** The route is now the source of truth; helpers use it for feature tests. */
async function goTo(path: string): Promise<void> {
  window.location.hash = `#${path}`;
  await waitFor(() => expect(window.location.hash).toBe(`#${path}`));
  // Wait until the loading gate has cleared before a test queries page content.
  await waitFor(() =>
    expect(screen.queryByText('Getting your case ready')).not.toBeInTheDocument(),
  );
}

/** Sample controls live in the account drawer, never in the primary chrome. */
async function openDemoTools(): Promise<void> {
  const summary = await screen.findByLabelText(/Open account menu/);
  const menu = summary.closest('details') as HTMLDetailsElement;
  menu.open = true;
  fireEvent.click(await screen.findByRole('button', { name: 'Demo tools' }));
  await screen.findByTestId('sample-toolbar');
}

async function selectCaseTab(name: string): Promise<void> {
  fireEvent.click(await screen.findByRole('tab', { name }));
}

describe('App', () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.location.hash = '';
    resetSampleWorkspace();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it('shows the sign-in form when no token is present', () => {
    stubApi();
    const { container } = render(<App />);
    expect(
      screen.getByRole('heading', { name: 'Your cargo journey, in clear view.' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.queryByTestId('role-badge')).not.toBeInTheDocument();
    // The sign-in card keeps the demo option nearby without a redundant tab.
    expect(container.querySelector('.shell--login')).toBeInTheDocument();
    expect(container.querySelector('.login-single-card')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Sign in' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Try a demo' })).toBeInTheDocument();
  });

  it('shows the homepage image beside the account panel and switches to demo mode', () => {
    stubApi();
    render(<App />);

    expect(
      screen.getByRole('img', { name: 'Cargo trucks lined up at a border checkpoint' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Account access' })).toBeInTheDocument();

    const demoButton = screen.getByRole('button', { name: 'Try a demo' });
    fireEvent.click(demoButton);

    expect(screen.getByRole('button', { name: 'Back to sign in' })).toBeInTheDocument();
    expect(screen.getByRole('tabpanel')).toHaveClass('login-mode--demo');
    fireEvent.click(screen.getByRole('button', { name: 'Back to sign in' }));
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('shows a four-role sign-in guide without embedding credentials', () => {
    stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    expect(screen.getByRole('heading', { name: 'Try a demo role' })).toBeInTheDocument();
    expect(screen.getAllByText('Clearing agent').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Importer / client').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Platform admin').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Driver').length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain('@');
  });

  it('reveals additional sample roles from the demo disclosure', () => {
    stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));

    const disclosure = screen.getByText('More sample roles').closest('details');
    expect(disclosure).not.toHaveAttribute('open');
    fireEvent.click(screen.getByText('More sample roles'));

    expect(disclosure).toHaveAttribute('open');
    expect(screen.getByTestId('sample-login-agency_owner')).toBeVisible();
  });

  it('opens the sample workspace when a login role card is tapped', async () => {
    const fetchMock = stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('guide-login-agent_staff'));

    expect(await screen.findByTestId('role-badge')).toHaveTextContent('Clearing agent');
    await openDemoTools();
    expect(screen.getByTestId('sample-toolbar')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('closes the Demo tools drawer on Escape', async () => {
    stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('guide-login-agent_staff'));
    await openDemoTools();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByTestId('sample-toolbar')).not.toBeInTheDocument());
  });

  it('keeps case search terms out of the shareable URL', async () => {
    stubApi();
    render(<App />);
    await signIn();
    await screen.findByTestId('case-reference');

    const input = screen.getByLabelText('Search cases');
    fireEvent.change(input, { target: { value: 'Example Imports' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);

    await waitFor(() => expect(window.location.hash).toBe('#/cases'));
    expect(window.location.hash).not.toContain('Example');
  });

  it('shows the signed-in role and the case file from the shipment endpoint', async () => {
    stubApi();
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('role-badge')).toHaveTextContent('Clearing agent');
    expect(await screen.findByTestId('case-reference')).toHaveTextContent('ZC-1001');
    expect(screen.getByTestId('case-client')).toHaveTextContent('Example Imports Ltd');
    expect(screen.getByTestId('case-route')).toHaveTextContent('Dar es Salaam → Lusaka');
    expect(screen.getByTestId('case-goods')).toHaveTextContent('Maize, 40 bags');
    expect(screen.getByTestId('case-stage')).toHaveTextContent('Duty paid');
  });

  it('shows a visual overview with one stage chip and a human timestamp', async () => {
    stubApi();
    render(<App />);
    await signIn();

    const overview = await screen.findByTestId('case-overview');
    expect(overview).toHaveTextContent(/Updated \d{2} Nov 2026, \d{2}:\d{2}/);
    expect(overview).toHaveTextContent('Recorded value');
    expect(overview).toHaveTextContent('Expected arrival');
    expect(overview).toHaveTextContent('People on this case');
    expect(overview.querySelector('.case-overview__ring')).toBeInTheDocument();
    expect(overview).not.toHaveTextContent('Last case update');
    expect(document.querySelector('.stage-track__caption')).toBeNull();

    const caseHeader = screen.getByTestId('case-stage').closest('.case-cockpit') as HTMLElement;
    expect(caseHeader.querySelectorAll('.status-pill')).toHaveLength(1);
  });

  it('shows real outbox outcomes and labels simulated SMS accurately', async () => {
    const fetchMock = stubApi();
    render(<App />);
    await signIn();
    await screen.findByTestId('case-reference');
    await goTo('/notifications');

    expect(await screen.findByText('Notification status')).toBeInTheDocument();
    expect(await screen.findByTestId('notification-status-value')).toHaveTextContent('skipped');
    expect(screen.getByText('Review sent')).toBeInTheDocument();
    expect(screen.getByTestId('notification-notice')).toHaveTextContent(
      /Simulated SMS via Zamtel shortcode\. No live integration/,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/notifications?limit=50'),
      expect.any(Object),
    );
  });

  it('lets agency staff record an off-platform payment against the issued invoice', async () => {
    const fetchMock = stubApi();
    render(<App />);
    await signIn();
    await selectCaseTab('Payments');

    expect(await screen.findByTestId('invoice-row')).toHaveTextContent('INV-0001');
    expect(screen.getByTestId('payment-notice')).toHaveTextContent(/not a ZRA assessment/);
    fireEvent.change(screen.getByLabelText('Payment amount in ZMW'), {
      target: { value: '600.00' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record payment' }));

    expect(await screen.findByTestId('payment-confirmation')).toHaveTextContent(
      /No money was moved by this app/,
    );
    const call = fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith('/invoices/i1/payments') && init?.method === 'POST',
    );
    expect(call).toBeDefined();
    expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({
      amountMinor: 60_000,
      method: 'mobile_money',
    });
  });

  it('keeps invoices from another case out of the selected case file', async () => {
    stubApi({
      invoices: [
        {
          id: 'i2',
          shipmentId: 's2',
          number: 'INV-9999',
          status: 'issued',
          currency: 'ZMW',
          subtotalMinor: 10_000,
          vatRateBp: 0,
          taxMinor: 0,
          totalMinor: 10_000,
          amountPaidMinor: 0,
          balanceMinor: 10_000,
          notes: 'Synthetic invoice for a different case.',
          vatVerificationStatus: 'NEEDS_VERIFICATION',
          vatRateSourceCitation: null,
          issuedAt: '2026-11-27T08:00:00.000Z',
          lines: [],
          payments: [],
        },
      ],
    });
    render(<App />);
    await signIn();
    await selectCaseTab('Payments');

    expect(await screen.findByTestId('case-reference')).toHaveTextContent('ZC-1001');
    expect(await screen.findByText('INV-0001')).toBeInTheDocument();
    expect(screen.queryByText('INV-9999')).not.toBeInTheDocument();
  });

  it('shows invoices read-only to an importer', async () => {
    stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();
    await selectCaseTab('Payments');

    expect(await screen.findByTestId('invoice-row')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Record payment' })).not.toBeInTheDocument();
    expect(screen.getByText(/Only agency staff can record a payment/)).toBeInTheDocument();
  });

  it('does not show invoices to the driver role', async () => {
    stubApi({ role: 'driver' });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('checkin-card')).toBeInTheDocument();
    expect(screen.queryByText('Invoices & payments')).not.toBeInTheDocument();
  });

  it('shows agency-configured guidance with its verification status', async () => {
    const fetchMock = stubApi({ role: 'platform_admin' });
    render(<App />);
    await signIn();
    await screen.findByTestId('case-reference');
    await goTo('/guidance');

    expect(await screen.findByTestId('guidance-row')).toHaveTextContent('TPIN registration');
    expect(screen.getByTestId('guidance-verification')).toHaveTextContent('Needs verification');
    expect(screen.getByTestId('guidance-notice')).toHaveTextContent(/guidance only/);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/guidance'),
      expect.any(Object),
    );
  });

  it('loads detailed case data when the app starts on a deep link', async () => {
    const fetchMock = stubApi();
    sessionStorage.setItem('zclear_demo_token', 'demo-token');
    window.location.hash = '#/cases/s1/overview';

    render(<App />);

    expect(await screen.findByTestId('case-goods')).toHaveTextContent('Maize, 40 bags');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/shipments/s1'),
      expect.any(Object),
    );
  });

  it('replaces the loaded case detail when a deep link switches cases', async () => {
    const second = {
      ...summary,
      id: 's2',
      reference: 'ZC-2002',
      clientName: 'Second Imports Ltd',
      stage: 'docs_received',
    };
    const fetchMock = stubApi({ shipments: [summary, second] });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('case-reference')).toHaveTextContent('ZC-1001');
    await goTo('/cases/s2/overview');

    await waitFor(() => expect(screen.getByTestId('case-reference')).toHaveTextContent('ZC-2002'));
    expect(screen.queryByText('Example Imports Ltd')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/shipments/s2'),
      expect.any(Object),
    );
  });

  it('lets agency staff open registry guidance from the dashboard action', async () => {
    stubApi({ role: 'agency_owner' });
    render(<App />);
    await signIn();
    await goTo('/guidance');

    expect(await screen.findByTestId('guidance-row')).toHaveTextContent('TPIN registration');
  });

  it('lets agency staff add a tenant-scoped checklist requirement', async () => {
    const fetchMock = stubApi({ role: 'agency_owner' });
    render(<App />);
    await signIn();
    await goTo('/requirements');

    expect(await screen.findByText('Checklist rules')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('add-requirement'));
    const form = await screen.findByTestId('requirement-form');
    fireEvent.change(within(form).getByLabelText('Label'), {
      target: { value: 'Commercial invoice' },
    });
    fireEvent.change(within(form).getByLabelText('Document type'), {
      target: { value: 'commercial_invoice' },
    });
    fireEvent.submit(form);

    await waitFor(() =>
      expect(screen.getByTestId('requirement-row')).toHaveTextContent('Commercial invoice'),
    );
    expect(screen.getByTestId('requirement-verification')).toHaveTextContent('Needs verification');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/requirements',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('requires a source before a rule can be marked verified', async () => {
    const fetchMock = stubApi({ role: 'agency_owner' });
    render(<App />);
    await signIn();
    await goTo('/requirements');

    fireEvent.click(await screen.findByTestId('add-requirement'));
    const form = await screen.findByTestId('requirement-form');
    fireEvent.change(within(form).getByLabelText('Label'), {
      target: { value: 'Verified invoice rule' },
    });
    fireEvent.change(within(form).getByLabelText('Document type'), {
      target: { value: 'verified_invoice' },
    });
    fireEvent.change(within(form).getByLabelText('Verification'), {
      target: { value: 'VERIFIED' },
    });
    fireEvent.submit(form);

    expect(await screen.findByRole('alert')).toHaveTextContent('verified rule needs a source link');
    expect(fetchMock).not.toHaveBeenCalledWith(
      '/api/v1/requirements',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('lets agency staff edit and remove a requirement after confirmation', async () => {
    const fetchMock = stubApi({
      role: 'agency_owner',
      requirements: [
        {
          id: 'r1',
          shipmentType: 'import',
          caseKind: null,
          docType: 'bill_of_lading',
          label: 'Bill of lading',
          isMandatory: true,
          sortOrder: 1,
          isActive: true,
          sourceUrl: null,
          effectiveDate: null,
          verificationStatus: 'NEEDS_VERIFICATION',
        },
      ],
    });
    render(<App />);
    await signIn();
    await goTo('/requirements');

    const table = await screen.findByTestId('requirement-table');
    expect(within(table).getByText('Bill of lading')).toBeInTheDocument();
    fireEvent.click(within(table).getAllByRole('button', { name: 'Edit' })[0] as HTMLElement);
    const form = await screen.findByTestId('requirement-form');
    fireEvent.change(within(form).getByLabelText('Label'), {
      target: { value: 'Updated bill of lading' },
    });
    fireEvent.submit(form);

    await waitFor(() =>
      expect(screen.getByTestId('requirement-table')).toHaveTextContent('Updated bill of lading'),
    );
    const patchCall = fetchMock.mock.calls.find(
      ([url, init]) => url === '/api/v1/requirements/r1' && init?.method === 'PATCH',
    );
    expect(patchCall).toBeDefined();
    const patchBody = JSON.parse(String(patchCall?.[1]?.body ?? '{}')) as Record<string, unknown>;
    expect(patchBody).not.toHaveProperty('docType');
    expect(patchBody).not.toHaveProperty('caseKind');
    expect(patchBody).not.toHaveProperty('shipmentType');

    const updatedTable = screen.getByTestId('requirement-table');
    fireEvent.click(
      within(updatedTable).getAllByRole('button', { name: 'Remove' })[0] as HTMLElement,
    );
    fireEvent.click(
      within(updatedTable).getAllByRole('button', { name: 'Confirm remove' })[0] as HTMLElement,
    );

    await waitFor(() => expect(screen.queryByTestId('requirement-table')).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/requirements/r1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('keeps requirements read-only and off-limits to importers', async () => {
    stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();
    await goTo('/requirements');

    await waitFor(() => expect(window.location.hash).toBe('#/'));
    expect(screen.queryByTestId('requirement-table')).not.toBeInTheDocument();
    expect(screen.queryByTestId('add-requirement')).not.toBeInTheDocument();
  });

  it('explains that sample roles do not manage live requirements', async () => {
    const fetchMock = stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('guide-login-platform_admin'));
    await screen.findByTestId('role-badge');
    await goTo('/requirements');

    expect(await screen.findByText('Agency account needed')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('/requirements'),
      expect.any(Object),
    );
  });

  it('marks only one rail item current on the reviews route', async () => {
    stubApi();
    render(<App />);
    await signIn();
    await goTo('/reviews');

    const rail = await screen.findByTestId('app-rail');
    await waitFor(() => {
      expect(rail.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
      expect(within(rail).getByRole('button', { name: 'Reviews' })).toHaveAttribute(
        'aria-current',
        'page',
      );
    });
  });

  it('names the case tab in the top bar', async () => {
    stubApi();
    render(<App />);
    await signIn();
    await goTo('/cases/s1/documents');

    await waitFor(() =>
      expect(document.querySelector('.topbar__place strong')).toHaveTextContent('Documents'),
    );
  });

  it('does not show registry guidance to the driver role', async () => {
    stubApi({ role: 'driver' });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('checkin-card')).toBeInTheDocument();
    expect(screen.queryByText('Registry guidance')).not.toBeInTheDocument();
  });

  it('does not show delivery outcomes to the driver role', async () => {
    stubApi({ role: 'driver' });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('checkin-card')).toBeInTheDocument();
    expect(screen.queryByText('Notification status')).not.toBeInTheDocument();
  });

  it('shows agency staff a real review inbox backed by GET /reviews', async () => {
    const fetchMock = stubApi();
    render(<App />);
    await signIn();
    await goTo('/reviews');

    expect(await screen.findByText('Review inbox')).toBeInTheDocument();
    expect(await screen.findByText('Waiting for importer')).toBeInTheDocument();
    expect(screen.getByText('Answer importer query')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/reviews?limit=50'),
      expect.any(Object),
    );
  });

  it('shows draft-versus-record values and approval identity from GET /reviews', async () => {
    stubApi({
      approvedReview: true,
      reviewFindings: [
        {
          code: 'tpin_mismatch',
          field: 'consignment.tpin',
          message: 'TPIN on the shipment does not match the importer record.',
          severity: 'warning',
          draftValue: '9998887776',
          sourceValue: '1001111222',
        },
      ],
    });
    render(<App />);
    await signIn();

    const findings = await screen.findByTestId('review-findings-r1');
    expect(findings).toHaveTextContent('Draft: 9998887776');
    expect(findings).toHaveTextContent('Record: 1001111222');
    expect(screen.getByTestId('review-approval-r1')).toHaveTextContent('staff@example.com');
    expect(screen.getByTestId('review-approval-r1')).toHaveTextContent('Revision 3');
  });

  it('does not show the staff review inbox to an importer', async () => {
    stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('case-reference')).toBeInTheDocument();
    expect(screen.queryByText('Review inbox')).not.toBeInTheDocument();
  });

  it('lets the assigned driver record a manual check-in without changing the stage', async () => {
    const fetchMock = stubApi({ role: 'driver' });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('role-badge')).toHaveTextContent('Driver');
    expect(await screen.findByText('Driver check-in')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Border post'), {
      target: { value: 'Kasumbalesa' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record check-in' }));

    expect(await screen.findByTestId('checkin-status')).toHaveTextContent('stage is unchanged');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/shipments/s1/check-in'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('shows the read-only stage timeline in the Activity tab', async () => {
    stubApi();
    render(<App />);
    await signIn();
    await selectCaseTab('Activity');

    const timeline = (await screen.findByRole('heading', { name: 'Stage history' })).closest(
      'section',
    ) as HTMLElement;
    expect(within(timeline).getByText('Draft sent')).toBeInTheDocument();
    expect(within(timeline).getByText('Submitted to customs')).toBeInTheDocument();
    expect(within(timeline).getByText(/Read-only stage history/)).toBeInTheDocument();
    expect(within(timeline).getByText(/You/)).toBeInTheDocument();
    expect(within(timeline).queryByText(/[0-9a-f]{8}-[0-9a-f]{4}/)).not.toBeInTheDocument();
    expect(screen.queryByText('Audit log')).not.toBeInTheDocument();
  });

  it('makes an importer role obvious in the header', async () => {
    stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('role-badge')).toHaveTextContent('Importer / client');
  });

  it('shows the importer a provenance-labelled checklist, not official claims', async () => {
    stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('checklist-unverified-banner')).toHaveTextContent(
      /not an official ZRA requirement/,
    );
    expect(screen.getByTestId('checklist-proof_of_purchase')).toHaveTextContent(
      'Proof of purchase',
    );
    expect(screen.getByTestId('checklist-proof_of_purchase')).toHaveTextContent('Unverified');
    expect(screen.getByTestId('checklist-missing')).toHaveTextContent('Still needed: 1');
  });

  it('shows the importer plain-language status with the ASYCUDA boundary notice', async () => {
    stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();

    const answers = await screen.findByTestId('case-status-answers');
    expect(answers).toHaveTextContent('Where is my case?');
    expect(answers).toHaveTextContent('Duty paid');
    expect(answers).toHaveTextContent('No unpaid invoice balance is recorded');
    expect(screen.getByTestId('case-status-notice')).toHaveTextContent(
      /does not assess duty or decide release/,
    );
  });

  it('lets an importer query the agent when the recorded value is disputed', async () => {
    const fetchMock = stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('valuation-amount')).toHaveTextContent(/320/);
    expect(screen.getByTestId('valuation-notice')).toHaveTextContent(/not a customs assessment/);
    fireEvent.change(screen.getByLabelText(/If this is not what you meant/), {
      target: { value: 'The value does not match my records.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send question to my agent' }));

    expect(await screen.findByTestId('valuation-confirmation')).toHaveTextContent(/recorded/);
    expect(await screen.findByTestId('recorded-question')).toHaveTextContent(
      'The value does not match my records.',
    );
    const call = fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith('/api/v1/reviews/r1/query') && init?.method === 'POST',
    );
    expect(call).toBeDefined();
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({
      message: 'The value does not match my records.',
    });
  });

  it('shows labelled compliance prompts and refuses to guess a figure', async () => {
    const fetchMock = stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('compliance-prompts')).toHaveTextContent(
      'Confirm with your agency: Proof of purchase.',
    );
    expect(screen.getByTestId('compliance-notice')).toHaveTextContent(/not legal advice/);
    expect(screen.getAllByText(/NEEDS_VERIFICATION/).length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText('HS code'), { target: { value: '1102200000' } });
    fireEvent.change(screen.getByLabelText('Value in ZMW'), { target: { value: '320000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check for a verified figure' }));

    expect(await screen.findByTestId('estimate-refusal')).toHaveTextContent(
      /no verified tariff rule/i,
    );
    expect(screen.queryByTestId('estimate-result')).not.toBeInTheDocument();
    const call = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith('/api/v1/compliance/estimate') && init?.method === 'POST',
    );
    expect(call).toBeDefined();
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({
      hsCode: '1102200000',
      customsValueMinor: 32000000,
      currency: 'ZMW',
    });
  });

  it('does not show the importer checklist to agent staff', async () => {
    stubApi();
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('case-reference')).toBeInTheDocument();
    expect(screen.queryByText('Your document checklist')).not.toBeInTheDocument();
    expect(screen.queryByTestId('case-status-answers')).not.toBeInTheDocument();
    expect(screen.queryByTestId('recorded-valuation')).not.toBeInTheDocument();
    expect(screen.queryByTestId('compliance-prompts')).not.toBeInTheDocument();
  });

  it('lets an importer open a typed case before any agent is appointed', async () => {
    const importer = {
      id: 'u9',
      tenantId: 't9',
      email: 'importer@example.com',
      role: 'client_viewer',
    };
    const created = {
      ...summary,
      id: 's9',
      reference: 'CASE-ABC123',
      clientName: 'New Imports Ltd',
      consignment: { caseKind: 'vehicle', vehicle: { make: 'Toyota' } },
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/auth/login')) {
        return jsonResponse({ accessToken: 'importer-token', user: importer });
      }
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(importer);
      if (url.endsWith('/api/v1/shipments?limit=50')) return jsonResponse([]);
      if (url.endsWith('/api/v1/shipments/s9')) {
        return jsonResponse({ ...created, events: [] });
      }
      if (url.endsWith('/api/v1/cases') && init?.method === 'POST') {
        return jsonResponse(created, 201);
      }
      return jsonResponse({ error: { message: 'Not found' } }, 404);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);
    await signIn();
    await waitFor(() => expect(window.location.hash).toBe('#/cases'));
    fireEvent.click(await screen.findByRole('button', { name: 'New case' }));

    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'New Imports Ltd' } });
    fireEvent.change(screen.getByLabelText('Phone or email'), {
      target: { value: '+260970000009' },
    });
    fireEvent.change(screen.getByLabelText('Make'), { target: { value: 'Toyota' } });
    fireEvent.change(screen.getByLabelText('Model'), { target: { value: 'Hilux' } });
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2022' } });
    fireEvent.change(screen.getByLabelText('VIN or chassis'), {
      target: { value: 'AHTFR22C000000001' },
    });
    fireEvent.change(screen.getByLabelText('Engine'), { target: { value: '2GD-FTV' } });
    fireEvent.change(screen.getByLabelText('Purchase price (ZMW)'), {
      target: { value: '18500000' },
    });
    fireEvent.change(screen.getByLabelText('Origin'), { target: { value: 'Japan' } });
    fireEvent.change(screen.getByLabelText('Port of entry'), { target: { value: 'Ndola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create case' }));
    await waitFor(() => expect(window.location.hash).toBe('#/cases/s9/overview'));

    expect(await screen.findByTestId('case-reference')).toHaveTextContent('CASE-ABC123');
    const call = fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith('/api/v1/cases') && init?.method === 'POST',
    );
    expect(call).toBeDefined();
    const body = JSON.parse(String(call?.[1]?.body)) as {
      clientName: string;
      consignment: { caseKind: string; vehicle: { purchasePriceMinor: number } };
    };
    expect(body.clientName).toBe('New Imports Ltd');
    expect(body.consignment.caseKind).toBe('vehicle');
    expect(body.consignment.vehicle.purchasePriceMinor).toBe(1850000000);
  });

  it('shows the API error message when sign-in fails', async () => {
    stubApi({ loginStatus: 401, loginMessage: 'Invalid email or password' });
    render(<App />);
    await signIn();

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.queryByTestId('case-reference')).not.toBeInTheDocument();
  });

  it('shows the importer a labelled agent directory with simulated licence status', async () => {
    stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();
    await screen.findByTestId('case-reference');
    await goTo('/agents');

    expect(await screen.findByTestId('agent-directory')).toBeInTheDocument();
    expect(screen.getByTestId('agent-directory-notice')).toHaveTextContent(
      /simulated, pending ZRA API/,
    );
    expect(await screen.findByTestId('agent-a1')).toHaveTextContent('Copperbelt Clearing');
    expect(screen.getByTestId('agent-licence-a1')).toHaveTextContent('Simulated, pending ZRA API');
  });

  it('keeps the agency directory importer-only and never probes it as an admin', async () => {
    const fetchMock = stubApi({ role: 'platform_admin' });
    render(<App />);
    await signIn();
    await screen.findByTestId('case-reference');

    window.location.hash = '#/agents';
    // RoleGuard sends the admin home rather than firing a guaranteed 403.
    await waitFor(() => expect(window.location.hash).toBe('#/'));
    expect(await screen.findByTestId('role-home')).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([input]) => String(input).endsWith('/api/v1/agent-profiles')),
    ).toBe(false);
  });

  it('shows one real agent directory on the phone and no mock controls', async () => {
    stubApi({ role: 'client_viewer' });
    setPhoneViewport();
    render(<App />);
    await signIn();

    const phoneNav = await screen.findByTestId('bottom-nav');
    fireEvent.click(within(phoneNav).getByRole('button', { name: 'Find an agent' }));
    expect(await screen.findByTestId('agent-directory')).toBeInTheDocument();
    expect(await screen.findByTestId('agent-a1')).toHaveTextContent('Copperbelt Clearing');
    expect(within(phoneNav).getByRole('button', { name: 'Find an agent' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    expect(screen.getAllByTestId('agent-directory')).toHaveLength(1);
    expect(screen.queryByText(/Sample, not ZRA figures/)).not.toBeInTheDocument();
  });

  it('requires explicit consent, appoints the chosen agent and asks the importer to sign in again', async () => {
    const fetchMock = stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();
    await screen.findByTestId('case-reference');
    await goTo('/agents');

    const appointButton = await screen.findByRole(
      'button',
      { name: 'Appoint this agent' },
      { timeout: 5000 },
    );
    expect(appointButton).toBeDisabled();
    fireEvent.click(screen.getByLabelText(/I understand my case and importer account/));
    expect(appointButton).toBeEnabled();
    fireEvent.click(appointButton);

    expect(await screen.findByTestId('appointment-notice')).toHaveTextContent(/Sign in again/);
    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
    const call = fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith('/api/v1/appointments') && init?.method === 'POST',
    );
    expect(call).toBeDefined();
    const body = JSON.parse(String(call?.[1]?.body)) as {
      caseId: string;
      agentUserId: string;
      consentText: string;
    };
    expect(body).toMatchObject({ caseId: 's1', agentUserId: 'agent-1' });
    expect(body.consentText.length).toBeGreaterThan(9);
  });

  it('hides the agent directory from staff and from cases that already have an agent', async () => {
    stubApi();
    render(<App />);
    await signIn();
    expect(await screen.findByTestId('case-reference')).toBeInTheDocument();
    expect(screen.queryByTestId('agent-directory')).not.toBeInTheDocument();
  });

  it('does not offer appointment again once an agent is assigned', async () => {
    stubApi({ role: 'client_viewer', assignedAgentId: 'agent-1' });
    render(<App />);
    await signIn();
    expect(await screen.findByTestId('case-reference')).toBeInTheDocument();
    expect(screen.queryByTestId('agent-directory')).not.toBeInTheDocument();
  });

  it('opens a fully usable sample workspace without credentials or network calls', async () => {
    const fetchMock = stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('sample-login-agent_staff'));
    await openDemoTools();

    expect(await screen.findByTestId('sample-toolbar')).toHaveTextContent('Sample data');
    expect(await screen.findByTestId('role-badge')).toHaveTextContent('Clearing agent');
    expect(await screen.findByTestId('case-reference')).toHaveTextContent('ZCLR-2041');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('records a one-tap manual stage change in the sample workspace', async () => {
    stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('sample-login-agent_staff'));

    expect(await screen.findByTestId('case-stage')).toHaveTextContent('In transit');
    fireEvent.click(screen.getByRole('button', { name: 'Mark Delivered' }));

    await waitFor(() => expect(screen.getByTestId('case-stage')).toHaveTextContent('Delivered'));
    expect(screen.getAllByText('Delivered').length).toBeGreaterThan(1);
    expect(screen.getByText(/Stage recorded: Delivered/)).toBeInTheDocument();
  });

  it('jumps from the sample case sheet to the real case sections', async () => {
    stubApi();
    setPhoneViewport();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('sample-login-client_viewer'));
    await waitFor(() => expect(window.location.hash).toMatch(/\/cases\/[^/]+/));

    const phoneNav = await screen.findByTestId('bottom-nav');
    fireEvent.click(within(phoneNav).getByRole('button', { name: 'My cases' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Quick view' }));
    await waitFor(() => expect(document.querySelector('.case-sheet')).not.toBeNull());
    const sheet = document.querySelector('.case-sheet') as HTMLElement;
    fireEvent.click(within(sheet).getByRole('tab', { name: 'Payments' }));
    expect(
      within(sheet).getByText(
        'Invoices and off-platform payment records are in the case file below.',
      ),
    ).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Go to payments' }));

    expect(sheet).not.toBeInTheDocument();
    await waitFor(() => expect(window.location.hash).toMatch(/\/payments$/));
    expect(await screen.findByRole('tab', { name: 'Payments' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('lets an importer approve their review in the sample workspace', async () => {
    stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('sample-login-client_viewer'));
    await selectCaseTab('Review');

    expect(
      await screen.findByRole('button', { name: 'Approve this revision' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('review-screen')).toHaveTextContent('Review draft');
    fireEvent.click(screen.getByRole('button', { name: 'Approve this revision' }));

    expect(await screen.findByText('Review complete')).toBeInTheDocument();
    expect(screen.getByText(/agency still handles the manual handoff/)).toBeInTheDocument();
    expect(screen.getByTestId('review-approval')).toHaveTextContent('importer@sample.invalid');
    expect(screen.getByTestId('review-approval')).toHaveTextContent('Revision 3');
  });

  it('runs the nine-step guided demo with presentation mode and a reset control', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(await screen.findByTestId('start-guided-demo'));

    expect(await screen.findByTestId('demo-guide')).toBeInTheDocument();
    expect(screen.getByTestId('demo-step-count')).toHaveTextContent('Step 1 of 9');
    expect(screen.getByRole('heading', { name: 'Start with the importer' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    await waitFor(() =>
      expect(screen.getByTestId('demo-step-count')).toHaveTextContent('Step 2 of 9'),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    await waitFor(() =>
      expect(screen.getByTestId('demo-step-count')).toHaveTextContent('Step 3 of 9'),
    );
    await waitFor(() => expect(window.location.hash).toBe('#/reviews'), { timeout: 10_000 });
    await waitFor(() =>
      expect(document.querySelector('.shell--with-rail')).toHaveAttribute(
        'data-role',
        'agent_staff',
      ),
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Presentation mode' }));
    await waitFor(() => expect(document.body.dataset.presenting).toBe('true'));
    fireEvent.click(screen.getByRole('button', { name: 'Exit presentation mode' }));
    await waitFor(() => expect(document.body.dataset.presenting).toBeUndefined());

    fireEvent.click(
      screen.getByRole('button', { name: 'Go to step 9: Close with the feature phone' }),
    );
    await waitFor(() =>
      expect(screen.getByTestId('demo-step-count')).toHaveTextContent('Step 9 of 9'),
    );
    expect(screen.getByRole('button', { name: 'Finish demo' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reset demo' }));
    await waitFor(() =>
      expect(screen.getByTestId('demo-step-count')).toHaveTextContent('Step 1 of 9'),
    );
  }, 15_000);

  it('explains a draft-check error from the sample review surface', async () => {
    stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('sample-login-agent_staff'));
    await selectCaseTab('Review');

    fireEvent.click(await screen.findByTestId('copilot-trigger-draft-error'));
    expect(await screen.findByTestId('copilot-drawer')).toBeInTheDocument();
    expect(screen.getByTestId('copilot-honesty')).toHaveTextContent(COPILOT_HONESTY_LABEL);
    expect(screen.getByTestId('copilot-answer-draft-error')).toHaveTextContent(
      copilotPrompt('draft-error').answer,
    );

    fireEvent.click(screen.getByTestId('copilot-chip-advance-tax'));
    expect(screen.getByTestId('copilot-answer-advance-tax')).toHaveTextContent(
      copilotPrompt('advance-tax').answer,
    );
    expect(screen.getByTestId('copilot-answer-advance-tax')).toHaveTextContent(/ASYCUDA World/);
  });

  it('explains the commercial invoice from the importer checklist row', async () => {
    stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('sample-login-client_viewer'));
    await selectCaseTab('Documents');

    const row = await screen.findByTestId('checklist-commercial_invoice');
    fireEvent.click(within(row).getByRole('button', { name: 'What is this document?' }));
    expect(await screen.findByTestId('copilot-answer-commercial-invoice')).toHaveTextContent(
      copilotPrompt('commercial-invoice').answer,
    );
  });

  it('offers a working refresh prompt for a stale live review instead of approval', async () => {
    const fetchMock = stubApi({ role: 'client_viewer', staleLatestReview: true });
    render(<App />);
    await signIn();
    await selectCaseTab('Review');

    expect(await screen.findByText('A newer draft is available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve this revision' })).toBeDisabled();

    const countReviews = () =>
      fetchMock.mock.calls.filter(([url]) => String(url).includes('/reviews?limit=50')).length;
    const before = countReviews();
    fireEvent.click(screen.getByTestId('review-refresh'));

    await waitFor(() => expect(countReviews()).toBeGreaterThan(before));
    expect(await screen.findByText('A newer draft is available')).toBeInTheDocument();
  });

  it('shows agency staff a refresh prompt on a stale review in the live inbox', async () => {
    stubApi({ staleReview: true });
    render(<App />);
    await signIn();
    await screen.findByTestId('case-reference');
    await goTo('/reviews');

    expect(await screen.findByText('Review inbox')).toBeInTheDocument();
    expect(await screen.findByText('A newer draft is available')).toBeInTheDocument();
    expect(screen.getAllByTestId(/^review-refresh-/).length).toBeGreaterThan(0);
  });

  it('carries an importer query into the staff inbox when the sample role switches', async () => {
    stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('sample-login-client_viewer'));
    await selectCaseTab('Review');

    expect(await screen.findByLabelText('Question for your agent')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Question for your agent'), {
      target: { value: 'Please check the sample value.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ask a question about this revision' }));

    expect(await screen.findByText(/Question recorded on revision/)).toBeInTheDocument();
    await openDemoTools();
    fireEvent.change(screen.getByLabelText('Switch sample role'), {
      target: { value: 'agent_staff' },
    });
    await waitFor(() =>
      expect(screen.getByTestId('role-badge')).toHaveTextContent('Clearing agent'),
    );
    await goTo('/reviews');

    expect(await screen.findByText('Review inbox')).toBeInTheDocument();
    expect(await screen.findByText('Query: Please check the sample value.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Send revision' })).toBeInTheDocument();
  });

  it('restores the seeded sample case when sample data is reset', async () => {
    stubApi();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('sample-login-agent_staff'));

    expect(await screen.findByTestId('case-stage')).toHaveTextContent('In transit');
    fireEvent.click(screen.getByRole('button', { name: 'Mark Delivered' }));
    expect(await screen.findByTestId('case-stage')).toHaveTextContent('Delivered');

    await openDemoTools();
    fireEvent.click(screen.getByRole('button', { name: 'Reset sample data' }));

    await waitFor(() => expect(screen.getByTestId('case-stage')).toHaveTextContent('In transit'));
    expect(screen.queryByText(/Stage recorded: Delivered/)).not.toBeInTheDocument();
  });

  it('clears an expired session and returns to the sign-in choice', async () => {
    sessionStorage.setItem('zclear_demo_token', 'expired-token');
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/api/v1/auth/me')) {
        return jsonResponse({ error: { message: 'Session expired' } }, 401);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Session expired/);
    expect(sessionStorage.getItem('zclear_demo_token')).toBeNull();
  });

  it('does not fetch a deep-linked case before the session probe succeeds', async () => {
    sessionStorage.setItem('zclear_demo_token', 'expired-token');
    window.location.hash = '#/cases/s1/overview';
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/api/v1/auth/me')) {
        return jsonResponse({ error: { message: 'Session expired' } }, 401);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
    // The case request used to fire alongside the session probe, producing a
    // second 401 and racing the session-clear message.
    const detailCalls = fetchMock.mock.calls.filter(([input]) =>
      String(input).includes('/api/v1/shipments/'),
    );
    expect(detailCalls).toHaveLength(0);
  });

  it('navigates from one phone bottom bar without a hamburger drawer', async () => {
    stubApi({ role: 'client_viewer' });
    setPhoneViewport();
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('bottom-nav')).toBeInTheDocument();
    expect(screen.queryByTestId('app-rail')).not.toBeInTheDocument();
    expect(screen.queryByTestId('nav-toggle')).not.toBeInTheDocument();
    const phoneNav = screen.getByTestId('bottom-nav');
    fireEvent.click(within(phoneNav).getByRole('button', { name: 'Find an agent' }));

    expect(await screen.findByTestId('agent-directory')).toBeInTheDocument();
    expect(screen.queryByTestId('nav-drawer')).not.toBeInTheDocument();
    expect(within(phoneNav).getByRole('button', { name: 'Find an agent' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('renders exactly one navigation model for each viewport', async () => {
    stubApi();
    const desktop = render(<App />);
    await signIn();
    expect(await screen.findByTestId('app-rail')).toBeInTheDocument();
    expect(screen.queryByTestId('bottom-nav')).not.toBeInTheDocument();
    desktop.unmount();
    sessionStorage.clear();

    setPhoneViewport();
    render(<App />);
    await signIn();
    expect(await screen.findByTestId('bottom-nav')).toBeInTheDocument();
    expect(screen.queryByTestId('app-rail')).not.toBeInTheDocument();
  });

  it('gives a platform admin one overview with tiles, activity and quick actions', async () => {
    stubApi({ role: 'platform_admin' });
    render(<App />);
    await signIn();
    // Wait for the case detail, not just the summary row: the dashboard's
    // recent activity comes from the loaded event log.
    await screen.findByText('Draft sent');

    const rail = await screen.findByTestId('app-rail');
    fireEvent.click(within(rail).getByRole('button', { name: 'Dashboard' }));

    const home = await screen.findByTestId('role-home');
    expect(home).toHaveTextContent('Operations overview');
    expect(screen.getAllByTestId('home-tile')).toHaveLength(3);
    expect(screen.getByTestId('recent-activity')).toBeInTheDocument();
    expect(screen.getAllByTestId('quick-action')).toHaveLength(2);
    expect(screen.queryByText('Needs your action')).not.toBeInTheDocument();
  });

  it('puts the agent action card before tiles on the home screen', async () => {
    stubApi({ role: 'agent_staff' });
    render(<App />);
    await signIn();

    const rail = await screen.findByTestId('app-rail');
    fireEvent.click(within(rail).getByRole('button', { name: 'Dashboard' }));

    const action = await screen.findByText('Needs your action');
    const firstTile = await screen.findAllByTestId('home-tile');
    expect(
      action.compareDocumentPosition(firstTile[0] as HTMLElement) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('gives a driver one check-in page with no dashboard tiles', async () => {
    stubApi({ role: 'driver' });
    render(<App />);
    await signIn();

    expect(await screen.findByTestId('checkin-card')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Driver check-in' })).toBeInTheDocument();
    expect(screen.queryByTestId('home-tile')).not.toBeInTheDocument();
    expect(screen.queryByText('Needs your action')).not.toBeInTheDocument();
  });

  it('shows agent cases once in the case list and opens one as its own route', async () => {
    stubApi();
    render(<App />);
    await signIn();
    await goTo('/cases');

    const queue = await screen.findByTestId('case-queue');
    expect(queue).toHaveTextContent('ZC-1001');
    const row = within(queue).getAllByTestId('case-row')[0];
    if (!row) throw new Error('Missing case row');
    fireEvent.click(row);

    await waitFor(() => expect(window.location.hash).toBe('#/cases/s1'));
    expect(await screen.findByTestId('case-reference')).toHaveTextContent('ZC-1001');
  });

  it('uses the shared rail to open profile for staff', async () => {
    stubApi();
    render(<App />);
    await signIn();

    const rail = await screen.findByTestId('app-rail');
    fireEvent.click(within(rail).getByRole('button', { name: 'Settings' }));

    expect(await screen.findByTestId('profile-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('agent-workspace')).not.toBeInTheDocument();
  });

  it('presents the Portlink name in the shell', async () => {
    stubApi();
    render(<App />);
    await signIn();

    expect(await screen.findByRole('heading', { name: 'Portlink' })).toBeInTheDocument();
  });

  it('keeps six phone destinations including points and referrals', async () => {
    stubApi({ role: 'agent_staff' });
    setPhoneViewport();
    render(<App />);
    await signIn();

    const phoneNav = await screen.findByTestId('bottom-nav');
    expect(within(phoneNav).getAllByRole('button')).toHaveLength(6);
    expect(
      within(phoneNav).getByRole('button', { name: 'Points & referrals' }),
    ).toBeInTheDocument();
    expect(within(phoneNav).getByText('Rewards')).toBeInTheDocument();
  });

  it('opens the programme page from the home card and the navigation rail', async () => {
    const fetchMock = stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();
    await goTo('/');
    await screen.findByTestId('importer-home');

    const card = await screen.findByTestId('programme-card');
    expect(card).toHaveTextContent(/No earning rate/);
    fireEvent.click(within(card).getByRole('button', { name: 'Open programme' }));

    await waitFor(() => expect(window.location.hash).toBe('#/rewards'));
    expect(await screen.findByTestId('referral-records')).toHaveTextContent('0');
    expect(screen.getByTestId('referrals-notice')).toHaveTextContent(PROGRAM_NOT_CONFIGURED_NOTICE);
    expect(
      fetchMock.mock.calls.some(([input]) => String(input).endsWith('/api/v1/referrals/me')),
    ).toBe(true);

    const rail = screen.getByTestId('app-rail');
    expect(within(rail).getByRole('button', { name: 'Points & referrals' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('shows the programme card on an agency home without inventing rewards', async () => {
    stubApi();
    render(<App />);
    await signIn();
    await goTo('/');

    expect(await screen.findByTestId('role-home', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(await screen.findByTestId('programme-card')).toHaveTextContent(
      /No earning rate, reward or referral claim/,
    );
    expect(screen.queryByText(/earn \d+/i)).not.toBeInTheDocument();
  });

  it('opens the points and referrals side panel with unconfigured copy', async () => {
    const fetchMock = stubApi({ role: 'client_viewer' });
    render(<App />);
    await signIn();
    await screen.findByTestId('case-reference');
    await goTo('/settings');
    expect(screen.queryByTestId('status-and-limits')).not.toBeInTheDocument();
    fireEvent.click(await screen.findByTestId('status-open'));
    await waitFor(() => expect(window.location.hash).toBe('#/status'));
    expect(await screen.findByTestId('status-and-limits')).toBeInTheDocument();

    fireEvent.click(await screen.findByTestId('loyalty-open'));
    const panel = await screen.findByTestId('loyalty-panel');

    expect(await within(panel).findAllByText(PROGRAM_NOT_CONFIGURED_NOTICE)).toHaveLength(2);
    expect(within(panel).getByTestId('points-balance')).toHaveTextContent('Not available');
    expect(within(panel).getByTestId('referrals-notice')).toHaveTextContent(
      PROGRAM_NOT_CONFIGURED_NOTICE,
    );
    const loyaltyUrls = fetchMock.mock.calls
      .map(([input]) => String(input))
      .filter((url) => url.includes('/points/') || url.includes('/referrals/'));
    expect(loyaltyUrls).toEqual([
      expect.stringContaining('/api/v1/points/me'),
      expect.stringContaining('/api/v1/referrals/me'),
    ]);

    fireEvent.click(within(panel).getByRole('button', { name: 'Close programme panel' }));
    expect(screen.queryByTestId('loyalty-panel')).not.toBeInTheDocument();
  });

  it('shows a denied loyalty panel to a sample driver without a request', async () => {
    const fetchMock = stubApi();
    setPhoneViewport();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
    fireEvent.click(screen.getByTestId('guide-login-driver'));
    expect(await screen.findByTestId('role-badge')).toHaveTextContent('Driver');

    await goTo('/settings');
    fireEvent.click(await screen.findByTestId('status-open'));
    await waitFor(() => expect(window.location.hash).toBe('#/status'));
    fireEvent.click(await screen.findByTestId('loyalty-open'));
    const panel = await screen.findByTestId('loyalty-panel');
    expect(within(panel).getByText('Not available for this role')).toBeInTheDocument();
    expect(within(panel).getByTestId('loyalty-sample-label')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never presents clock skew as a future last update', () => {
    const ahead = new Date(Date.now() + 10 * 60_000).toISOString();
    expect(updatedLabelFor(ahead)).toBe('just now');
    expect(updatedLabelFor('not-a-date')).toBeUndefined();
    expect(updatedLabelFor(undefined)).toBeUndefined();
  });
});
