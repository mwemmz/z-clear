import type { SampleRole } from '../api';

/**
 * The nine steps of the guided demo.
 *
 * Every step runs inside the in-browser sample workspace unless the presenter
 * repeats it against the seeded API (see docs/demo-runbook.md). The timings are
 * spoken-screen budgets, not test delays; the total must stay under 4:30 so the
 * recorded walkthrough fits a five-minute slot.
 */
export type DemoLens = 'real' | 'simulated' | 'mock' | 'roadmap';

export type DemoTab = 'overview' | 'documents' | 'review' | 'payments' | 'activity';

export interface DemoStep {
  id: string;
  title: string;
  /** What the presenter points at. */
  onScreen: string;
  /** The line to say. Plain text so it can be read aloud without markup. */
  narration: string;
  /** Screen-time budget in seconds. */
  seconds: number;
  role: SampleRole;
  /** Static route. Ignored when `tab` is set. */
  path: string;
  tab?: DemoTab;
  /** Pick the importer case that has no assigned agent yet. */
  pick?: 'unassigned';
  lens: DemoLens;
}

export const DEMO_BUDGET_SECONDS = 270;

export const DEMO_LENS_LABELS: Record<DemoLens, string> = {
  real: 'Real',
  simulated: 'Simulated',
  mock: 'Mock',
  roadmap: 'Roadmap',
};

export const DEMO_STEPS: readonly DemoStep[] = [
  {
    id: 'importer-home',
    title: 'Start with the importer',
    onScreen: 'Importer home and the released sample cases',
    narration:
      'Portlink keeps a clearing agent and their importer client on one shipment record. This is the sample workspace: synthetic data in this browser, no network request. The same screens are real in the API when signed in.',
    seconds: 15,
    role: 'client_viewer',
    path: '/',
    lens: 'simulated',
  },
  {
    id: 'agent-consent',
    title: 'Assign an agent with consent',
    onScreen: 'An unassigned sample case and its next action',
    narration:
      'The importer opens a case that has no agent. The directory and its licence lines are simulated until a verified source is connected; the appointment itself is an explicit, audited choice.',
    seconds: 25,
    role: 'client_viewer',
    path: '/cases',
    pick: 'unassigned',
    lens: 'simulated',
  },
  {
    id: 'agent-inbox',
    title: 'The agent review inbox',
    onScreen: 'Reviews inbox for the clearing agent',
    narration:
      'The clearing agent works from one review inbox. Sending a review creates a numbered revision, runs a deterministic draft check and records an append-only points entry. Nothing is sent to ZRA: customs happens in ASYCUDA World.',
    seconds: 30,
    role: 'agent_staff',
    path: '/reviews',
    lens: 'simulated',
  },
  {
    id: 'draft-check',
    title: 'Read the draft comparison',
    onScreen: 'Case review tab: revision, record and draft check',
    narration:
      'The draft check compares the draft with the case record. It is our own code, not a customs validation. A blocking finding stops a send and earns no points; a clear check keeps the draft eligible.',
    seconds: 30,
    role: 'agent_staff',
    tab: 'review',
    path: '/cases',
    lens: 'simulated',
  },
  {
    id: 'importer-query',
    title: 'The importer asks a question',
    onScreen: 'Importer review decision and the question form',
    narration:
      'The importer questions a detail on the current revision. This is a tenant-scoped sample transition with an audit entry and a recorded notification outcome; the SMS mock sends nothing.',
    seconds: 30,
    role: 'client_viewer',
    tab: 'review',
    path: '/cases',
    lens: 'simulated',
  },
  {
    id: 'agent-corrects',
    title: 'The agent corrects and resends',
    onScreen: 'Agent review row after a revision is raised',
    narration:
      'The agent corrects the case and raises a new revision. Material edits bump review freshness, so a superseded or stale approval is rejected. In the real API both cases return 409.',
    seconds: 35,
    role: 'agent_staff',
    tab: 'review',
    path: '/cases',
    lens: 'simulated',
  },
  {
    id: 'importer-approves',
    title: 'The importer approves the current revision',
    onScreen: 'Approve this revision on the importer case',
    narration:
      'The importer approves only their own assigned case, on the current revision, with a clear draft check. The API rejects an unassigned importer with 404 and a stale or blocked revision with 409, and audits the importer as actor. No approval is transmitted to ASYCUDA World.',
    seconds: 35,
    role: 'client_viewer',
    tab: 'review',
    path: '/cases',
    lens: 'simulated',
  },
  {
    id: 'case-file',
    title: 'One case file: invoice, anomaly and export',
    onScreen: 'Case overview, VAT invoice, anomaly flag and consent export',
    narration:
      'Documents, manual stages, quotes, invoices and recorded payments sit on the same case. The VAT invoice shows its configured source and verification state. The illustrative anomaly flag helps the agent catch an outlier before submission. Consent export is downloaded only when the agent chooses it; nothing is filed with ZRA.',
    seconds: 30,
    role: 'agent_staff',
    tab: 'overview',
    path: '/cases',
    lens: 'simulated',
  },
  {
    id: 'dial-pad',
    title: 'Close with the feature phone',
    onScreen: 'The dial-pad USSD simulator and SMS receipt',
    narration:
      'The importer needs no app. In the simulated USSD flow they dial the documented shortcode, see the one case, the next step and the invoice amount, and can request an SMS copy. Zamtel integration is not live. This is Portlink as familiar, low-friction trade support.',
    seconds: 20,
    role: 'client_viewer',
    path: '/ussd',
    lens: 'simulated',
  },
];

export const DEMO_TOTAL_SECONDS = DEMO_STEPS.reduce((total, step) => total + step.seconds, 0);

export function formatStepBudget(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
