import {
  COMPLIANCE_ASSISTANT_NOTICE,
  COMPLIANCE_ESTIMATE_NOTICE,
  IMPORTER_REVIEW_STATE_LABELS,
  PROGRAM_NOT_CONFIGURED_NOTICE,
  REVIEW_TRANSITIONS,
  caseStatusAnswers,
  compliancePrompts,
  personaliseChecklist,
  recordedValuation,
  type CaseKind,
  type ChecklistRule,
  type CompliancePrompt,
  type EstimateOutcome,
  type ImporterReviewAction,
  type ImporterReviewState,
  type PointLedgerEntry,
  type PointsSummary,
  type ProgramConfigSummary,
  type ReferralsSummary,
} from '@zclear/shared';
import type {
  AgentDirectoryEntry,
  AgentReviewSummary,
  AppointmentResult,
  CaseAgentRating,
  CaseThread,
  CaseStatus,
  CaseValuation,
  ComplianceAssistantResult,
  CreateCaseInput,
  InvoiceSummary,
  NotificationView,
  RegistryGuidanceView,
  ReviewQueryResult,
  ShipmentDetail,
  ShipmentEventSummary,
  ShipmentSummary,
  UserProfile,
} from './api';

/**
 * In-memory sample workspace. It mirrors the /api/v1 response shapes and never
 * sends a request. All identities are synthetic and clearly marked as samples;
 * nothing here is a ZRA figure or a live customs status.
 */

export const SAMPLE_ROLES = [
  'agency_owner',
  'agent_staff',
  'client_viewer',
  'platform_admin',
  'driver',
] as const;

export type SampleRole = (typeof SAMPLE_ROLES)[number];

export const SAMPLE_ROLE_LABELS: Record<SampleRole, string> = {
  agency_owner: 'Agency owner',
  agent_staff: 'Clearing agent',
  client_viewer: 'Importer / client',
  platform_admin: 'Platform admin',
  driver: 'Driver',
};

const AGENCY_TENANT = '10000000-0000-4000-8000-000000000001';
const IMPORTER_TENANT = '20000000-0000-4000-8000-000000000002';

const USERS: Record<SampleRole, UserProfile> = {
  agency_owner: {
    id: '00000000-0000-4000-8000-000000000011',
    tenantId: AGENCY_TENANT,
    email: 'owner@sample.invalid',
    role: 'agency_owner',
  },
  agent_staff: {
    id: '00000000-0000-4000-8000-000000000012',
    tenantId: AGENCY_TENANT,
    email: 'agent@sample.invalid',
    role: 'agent_staff',
  },
  client_viewer: {
    id: '00000000-0000-4000-8000-000000000021',
    tenantId: IMPORTER_TENANT,
    email: 'importer@sample.invalid',
    role: 'client_viewer',
  },
  platform_admin: {
    id: '00000000-0000-4000-8000-000000000013',
    tenantId: AGENCY_TENANT,
    email: 'admin@sample.invalid',
    role: 'platform_admin',
  },
  driver: {
    id: '00000000-0000-4000-8000-000000000014',
    tenantId: AGENCY_TENANT,
    email: 'driver@sample.invalid',
    role: 'driver',
  },
};

const AGENT_PROFILE_ID = '00000000-0000-4000-8000-000000000031';
const AGENT_USER_ID = '00000000-0000-4000-8000-000000000012';

interface StoredShipment extends ShipmentDetail {
  tenantId: string;
  importerUserId: string;
}

interface SampleState {
  shipments: StoredShipment[];
  reviews: AgentReviewSummary[];
  invoices: InvoiceSummary[];
  notifications: NotificationView[];
  guidance: RegistryGuidanceView[];
  agentProfiles: AgentDirectoryEntry[];
  checklistRules: ChecklistRule[];
  nextCase: number;
  nextInvoice: number;
  nextReview: number;
  seq: number;
}

function ago(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function uuid(seed: number): string {
  return `00000000-0000-4000-8000-${String(seed).padStart(12, '0')}`;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function summaryOf(shipment: StoredShipment): ShipmentSummary {
  const {
    events: _events,
    tenantId: _tenantId,
    importerUserId: _importerUserId,
    ...summary
  } = shipment;
  return clone(summary);
}

function detailOf(shipment: StoredShipment): ShipmentDetail {
  const { tenantId: _tenantId, importerUserId: _importerUserId, ...detail } = shipment;
  return clone(detail);
}

function event(
  id: string,
  fromStage: ShipmentDetail['stage'] | null,
  toStage: ShipmentDetail['stage'],
  note: string,
  actorUserId: string,
  createdAt: string,
): ShipmentEventSummary {
  return {
    id,
    fromStage,
    toStage,
    note,
    source: 'manual',
    actorUserId,
    createdAt,
  };
}

function rule(
  docType: string,
  label: string,
  sortOrder: number,
  satisfied: boolean,
): ChecklistRule {
  return {
    docType,
    label,
    isMandatory: true,
    sortOrder,
    caseKind: null,
    sourceUrl: null,
    effectiveDate: null,
    verificationStatus: 'NEEDS_VERIFICATION',
    satisfied,
  };
}

function seedState(): SampleState {
  const importerId = USERS.client_viewer.id;
  const agentId = USERS.agent_staff.id;

  const shipments: StoredShipment[] = [
    {
      id: uuid(101),
      tenantId: IMPORTER_TENANT,
      importerUserId: importerId,
      reference: 'ZCLR-2041',
      clientName: 'Kafue Metals Ltd (sample)',
      clientContact: '+260970000001',
      type: 'import',
      stage: 'in_transit',
      holdReason: null,
      origin: 'Dar es Salaam',
      destination: 'Lusaka',
      consignment: {
        caseKind: 'goods',
        goods: {
          description: 'Packaged maize flour (sample)',
          quantity: 40,
          unit: 'bags',
          valueMinor: 32_000_000,
          currency: 'ZMW',
          origin: 'Dar es Salaam',
          portOfEntry: 'Nakonde',
        },
      },
      assignedAgentId: agentId,
      driverUserId: USERS.driver.id,
      createdAt: ago(60 * 24),
      updatedAt: ago(45),
      events: [
        event(uuid(201), null, 'docs_received', 'Sample documents received', agentId, ago(60 * 20)),
        event(
          uuid(202),
          'docs_received',
          'submitted',
          'Sample draft recorded',
          agentId,
          ago(60 * 12),
        ),
        event(uuid(203), 'submitted', 'duty_paid', 'Manual stage record', agentId, ago(60 * 5)),
        event(uuid(204), 'duty_paid', 'in_transit', 'Manual stage record', agentId, ago(45)),
      ],
    },
    {
      id: uuid(102),
      tenantId: IMPORTER_TENANT,
      importerUserId: importerId,
      reference: 'ZCLR-2038',
      clientName: 'Copperbelt Traders (sample)',
      clientContact: '+260970000002',
      type: 'import',
      stage: 'duty_assessed',
      holdReason: null,
      origin: 'Johannesburg',
      destination: 'Kitwe',
      consignment: {
        caseKind: 'goods',
        goods: {
          description: 'Motor spares (sample)',
          quantity: 12,
          unit: 'cartons',
          valueMinor: 18_500_000,
          currency: 'ZMW',
          origin: 'Johannesburg',
          portOfEntry: 'Kasumbalesa',
        },
      },
      assignedAgentId: agentId,
      driverUserId: null,
      createdAt: ago(60 * 15),
      updatedAt: ago(180),
      events: [
        event(uuid(205), null, 'docs_received', 'Sample documents received', agentId, ago(60 * 14)),
        event(uuid(206), 'docs_received', 'submitted', 'Manual stage record', agentId, ago(300)),
      ],
    },
    {
      id: uuid(103),
      tenantId: IMPORTER_TENANT,
      importerUserId: importerId,
      reference: 'ZCLR-2035',
      clientName: 'Sample Imports Co',
      clientContact: '+260970000003',
      type: 'import',
      stage: 'docs_received',
      holdReason: null,
      origin: 'Dubai',
      destination: 'Lusaka',
      consignment: {
        caseKind: 'goods',
        goods: {
          description: 'Household goods (sample)',
          quantity: 6,
          unit: 'packages',
          valueMinor: 9_400_000,
          currency: 'ZMW',
          origin: 'Dubai',
          portOfEntry: 'Chirundu',
        },
      },
      assignedAgentId: null,
      driverUserId: null,
      createdAt: ago(60 * 3),
      updatedAt: ago(60 * 3),
      events: [
        event(uuid(207), null, 'docs_received', 'Sample case opened', importerId, ago(60 * 3)),
      ],
    },
    {
      id: uuid(104),
      tenantId: IMPORTER_TENANT,
      importerUserId: importerId,
      reference: 'ZCLR-2042',
      clientName: 'Copperbelt Auto & Farm (sample)',
      clientContact: 'sample-contact-104@sample.invalid',
      type: 'import',
      stage: 'in_transit',
      holdReason: null,
      origin: 'Johannesburg',
      destination: 'Ndola',
      consignment: {
        caseKind: 'goods',
        goods: {
          description: 'Workshop and irrigation parts (sample)',
          quantity: 18,
          unit: 'cartons',
          valueMinor: 12_500_000,
          currency: 'ZMW',
          origin: 'Johannesburg',
          portOfEntry: 'Kasumbalesa',
        },
      },
      assignedAgentId: agentId,
      driverUserId: null,
      createdAt: ago(60 * 18),
      updatedAt: ago(32),
      events: [
        event(uuid(208), null, 'docs_received', 'Sample documents received', agentId, ago(60 * 17)),
        event(
          uuid(209),
          'docs_received',
          'submitted',
          'Sample manual stage record',
          agentId,
          ago(60 * 12),
        ),
        event(
          uuid(210),
          'submitted',
          'duty_assessed',
          'Sample manual stage record',
          agentId,
          ago(60 * 8),
        ),
        event(
          uuid(211),
          'duty_assessed',
          'duty_paid',
          'Sample manual stage record',
          agentId,
          ago(60 * 4),
        ),
        event(uuid(212), 'duty_paid', 'in_transit', 'Sample manual stage record', agentId, ago(32)),
      ],
    },
    {
      id: uuid(105),
      tenantId: IMPORTER_TENANT,
      importerUserId: importerId,
      reference: 'ZCLR-2043',
      clientName: 'Luangwa Solar Works (sample)',
      clientContact: 'sample-contact-105@sample.invalid',
      type: 'import',
      stage: 'duty_paid',
      holdReason: null,
      origin: 'Walvis Bay',
      destination: 'Lusaka',
      consignment: {
        caseKind: 'goods',
        goods: {
          description: 'Solar panel components (sample)',
          quantity: 24,
          unit: 'pallets',
          valueMinor: 28_750_000,
          currency: 'ZMW',
          origin: 'Walvis Bay',
          portOfEntry: 'Wenela',
        },
      },
      assignedAgentId: agentId,
      driverUserId: null,
      createdAt: ago(60 * 30),
      updatedAt: ago(60 * 3),
      events: [
        event(uuid(213), null, 'docs_received', 'Sample documents received', agentId, ago(60 * 28)),
        event(
          uuid(214),
          'docs_received',
          'submitted',
          'Sample manual stage record',
          agentId,
          ago(60 * 20),
        ),
        event(
          uuid(215),
          'submitted',
          'duty_assessed',
          'Sample manual stage record',
          agentId,
          ago(60 * 11),
        ),
        event(
          uuid(216),
          'duty_assessed',
          'duty_paid',
          'Sample manual stage record',
          agentId,
          ago(60 * 3),
        ),
      ],
    },
    {
      id: uuid(106),
      tenantId: IMPORTER_TENANT,
      importerUserId: importerId,
      reference: 'ZCLR-2044',
      clientName: 'Kabwe Fresh Produce (sample)',
      clientContact: 'sample-contact-106@sample.invalid',
      type: 'import',
      stage: 'submitted',
      holdReason: null,
      origin: 'Harare',
      destination: 'Kabwe',
      consignment: {
        caseKind: 'goods',
        goods: {
          description: 'Packaged dried beans (sample)',
          quantity: 60,
          unit: 'sacks',
          valueMinor: 7_200_000,
          currency: 'ZMW',
          origin: 'Harare',
          portOfEntry: 'Chirundu',
        },
      },
      assignedAgentId: agentId,
      driverUserId: null,
      createdAt: ago(60 * 9),
      updatedAt: ago(60 * 2),
      events: [
        event(uuid(217), null, 'docs_received', 'Sample documents received', agentId, ago(60 * 8)),
        event(
          uuid(218),
          'docs_received',
          'submitted',
          'Sample manual stage record',
          agentId,
          ago(60 * 2),
        ),
      ],
    },
    {
      id: uuid(107),
      tenantId: IMPORTER_TENANT,
      importerUserId: importerId,
      reference: 'ZCLR-2045',
      clientName: 'Mosi Household Imports (sample)',
      clientContact: 'sample-contact-107@sample.invalid',
      type: 'import',
      stage: 'docs_received',
      holdReason: null,
      origin: 'Dubai',
      destination: 'Livingstone',
      consignment: {
        caseKind: 'goods',
        goods: {
          description: 'Household water pumps (sample)',
          quantity: 10,
          unit: 'crates',
          valueMinor: 11_800_000,
          currency: 'ZMW',
          origin: 'Dubai',
          portOfEntry: 'Kazungula',
        },
      },
      assignedAgentId: agentId,
      driverUserId: null,
      createdAt: ago(60 * 6),
      updatedAt: ago(60 * 6),
      events: [
        event(uuid(219), null, 'docs_received', 'Sample documents received', agentId, ago(60 * 6)),
      ],
    },
    {
      id: uuid(108),
      tenantId: IMPORTER_TENANT,
      importerUserId: importerId,
      reference: 'ZCLR-2046',
      clientName: 'Northline Equipment Zambia (sample)',
      clientContact: 'sample-contact-108@sample.invalid',
      type: 'import',
      stage: 'released',
      holdReason: null,
      origin: 'Dar es Salaam',
      destination: 'Solwezi',
      consignment: {
        caseKind: 'goods',
        goods: {
          description: 'Small workshop equipment (sample)',
          quantity: 5,
          unit: 'sets',
          valueMinor: 23_600_000,
          currency: 'ZMW',
          origin: 'Dar es Salaam',
          portOfEntry: 'Nakonde',
        },
      },
      assignedAgentId: agentId,
      driverUserId: null,
      createdAt: ago(60 * 40),
      updatedAt: ago(60 * 7),
      events: [
        event(uuid(220), null, 'docs_received', 'Sample documents received', agentId, ago(60 * 39)),
        event(
          uuid(221),
          'docs_received',
          'submitted',
          'Sample manual stage record',
          agentId,
          ago(60 * 30),
        ),
        event(
          uuid(222),
          'submitted',
          'duty_assessed',
          'Sample manual stage record',
          agentId,
          ago(60 * 22),
        ),
        event(
          uuid(223),
          'duty_assessed',
          'duty_paid',
          'Sample manual stage record',
          agentId,
          ago(60 * 14),
        ),
        event(
          uuid(224),
          'duty_paid',
          'released',
          'Sample manual stage record',
          agentId,
          ago(60 * 7),
        ),
      ],
    },
  ];

  const firstShipment = shipments[0]!;
  const secondShipment = shipments[1]!;

  const reviews: AgentReviewSummary[] = [
    {
      id: uuid(301),
      shipmentId: firstShipment.id,
      revision: 3,
      state: 'in_review',
      message: 'Please confirm the sample destination and value before the manual handoff.',
      query: null,
      approvedAt: null,
      approvedBy: null,
      isStale: false,
      draftFindings: [],
      allowedActions: [...REVIEW_TRANSITIONS.in_review],
      createdAt: ago(90),
      updatedAt: ago(90),
    },
    {
      id: uuid(302),
      shipmentId: secondShipment.id,
      revision: 1,
      state: 'draft',
      message: 'Sample draft awaiting agency review.',
      query: null,
      approvedAt: null,
      approvedBy: null,
      isStale: false,
      draftFindings: [],
      allowedActions: [...REVIEW_TRANSITIONS.draft],
      createdAt: ago(120),
      updatedAt: ago(120),
    },
  ];

  const invoices: InvoiceSummary[] = [
    {
      id: uuid(401),
      shipmentId: firstShipment.id,
      number: 'INV-S001',
      status: 'issued',
      currency: 'ZMW',
      totalMinor: 60_000,
      amountPaidMinor: 0,
      balanceMinor: 60_000,
      notes: 'Synthetic agency service fee only. Not a ZRA assessment; no duty or VAT included.',
      vatVerificationStatus: 'NEEDS_VERIFICATION',
      issuedAt: ago(80),
      lines: [
        {
          chargeType: 'agency_fee',
          description: 'Agency clearance service fee (sample)',
          lineAmountMinor: 60_000,
        },
      ],
      payments: [],
    },
  ];

  const notifications: NotificationView[] = [
    {
      id: uuid(501),
      eventType: 'review.sent',
      entityType: 'importer_review',
      entityId: reviews[0]!.id,
      channel: 'sms_mock',
      status: 'skipped',
      detail: 'SMS mock: interface only, nothing sent',
      subject: `Review ready for ${firstShipment.reference}`,
      createdAt: ago(90),
    },
  ];

  return {
    shipments,
    reviews,
    invoices,
    notifications,
    guidance: [
      {
        id: uuid(601),
        stepKey: 'agency_onboarding',
        title: 'Agency onboarding note',
        detail: 'Sample guidance from the agency. Confirm current requirements with ZRA.',
        sortOrder: 1,
        isActive: true,
        sourceUrl: null,
        effectiveDate: null,
        verificationStatus: 'NEEDS_VERIFICATION',
        isVerified: false,
      },
    ],
    agentProfiles: sampleAgencies(),
    checklistRules: [
      rule('proof_of_purchase', 'Proof of purchase', 1, false),
      rule('packing_list', 'Packing list', 2, true),
      rule('importer_id', 'Importer identification', 3, false),
    ],
    nextCase: 4,
    nextInvoice: 402,
    nextReview: 303,
    seq: 700,
  };
}

const SAMPLE_AGENCIES = [
  ['Copperbelt Clearing', 'Ndola', 'Copperbelt, Kasumbalesa border', 'English, Bemba', [5, 4, 5]],
  [
    'Nakonde Gateway Clearing',
    'Nakonde',
    'Nakonde / Tunduma border',
    'English, Bemba, Swahili',
    [4, 5],
  ],
  ['Chirundu Border Agents', 'Chirundu', 'Chirundu, Lusaka', 'English, Nyanja', [4, 3]],
  ['Livingstone Freight Desk', 'Livingstone', 'Victoria Falls, Kazungula', 'English, Tonga', [5]],
  ['Lusaka ICD Brokers', 'Lusaka', 'Lusaka ICD, Chilanga', 'English, Nyanja, Bemba', [5, 4, 4]],
  [
    'Kasumbalesa Trade Services',
    'Kasumbalesa',
    'Kasumbalesa, Copperbelt',
    'English, Bemba, French',
    [],
  ],
] as const;

const SAMPLE_COMMENTS = [
  'Kept us posted at every stage.',
  'Clear document checklist up front.',
  'Helpful and quick to reply.',
] as const;

const sampleRatings = new Map<string, { rating: number; comment: string; createdAt: string }>();

type SampleMessageAuthor = 'importer' | 'agency' | 'operations';
interface SampleMessage {
  id: string;
  author: SampleMessageAuthor;
  body: string;
  createdAt: string;
}
const sampleThreads = new Map<string, SampleMessage[]>();
const NO_AGENT_MESSAGE_REASON = 'Messages open once an agent is appointed to this case.';

function messageAuthorOf(role: SampleRole): SampleMessageAuthor {
  if (role === 'client_viewer') return 'importer';
  if (role === 'platform_admin') return 'operations';
  return 'agency';
}

/** Two clearly synthetic opening messages, so the thread is not empty in a demo. */
function threadOf(shipment: StoredShipment): SampleMessage[] {
  const existing = sampleThreads.get(shipment.id);
  if (existing) return existing;
  const seeded: SampleMessage[] = shipment.assignedAgentId
    ? [
        {
          id: `msg-${shipment.id}-1`,
          author: 'importer',
          body: 'Hello, has the supplier invoice been added to the case yet?',
          createdAt: ago(95),
        },
        {
          id: `msg-${shipment.id}-2`,
          author: 'agency',
          body: 'Yes, it is under Documents. The next step is the duty payment; we will record it here when it is made.',
          createdAt: ago(80),
        },
      ]
    : [];
  sampleThreads.set(shipment.id, seeded);
  return seeded;
}

function threadView(role: SampleRole, shipment: StoredShipment): CaseThread {
  const mineAuthor = messageAuthorOf(role);
  const blocked = role === 'client_viewer' && !shipment.assignedAgentId;
  return {
    messages: threadOf(shipment).map((message) => ({
      id: message.id,
      author: message.author,
      mine: message.author === mineAuthor,
      body: message.body,
      createdAt: message.createdAt,
    })),
    canPost: !blocked,
    reason: blocked ? NO_AGENT_MESSAGE_REASON : null,
  };
}

function ratingView(shipment: StoredShipment): CaseAgentRating {
  const rating = sampleRatings.get(shipment.id) ?? null;
  const agencyName = shipment.assignedAgentId ? 'Sample clearing agency' : null;
  if (rating) return { canRate: false, reason: null, agencyName, rating };
  if (!shipment.assignedAgentId) {
    return { canRate: false, reason: 'No agent is appointed to this case.', agencyName, rating };
  }
  if (shipment.stage !== 'delivered') {
    return {
      canRate: false,
      reason: 'Ratings open once the case is delivered.',
      agencyName,
      rating,
    };
  }
  return { canRate: true, reason: null, agencyName, rating };
}

function sampleAgencies(): AgentDirectoryEntry[] {
  return SAMPLE_AGENCIES.map(([name, location, area, languages, ratings], index) => {
    const average =
      ratings.length === 0
        ? null
        : Math.round((ratings.reduce((sum, value) => sum + value, 0) / ratings.length) * 10) / 10;
    return {
      id: index === 0 ? AGENT_PROFILE_ID : uuid(310 + index),
      userId: index === 0 ? AGENT_USER_ID : uuid(320 + index),
      agencyName: `${name} (sample)`,
      location,
      serviceArea: area,
      languages,
      licenceStatus: 'SIMULATED' as const,
      licenceNotice: 'Simulated profile, pending verification',
      ratingAverage: average,
      ratingCount: ratings.length,
      recentRatings: ratings.map((rating, ratingIndex) => ({
        rating,
        comment: SAMPLE_COMMENTS[ratingIndex % SAMPLE_COMMENTS.length] ?? '',
        reviewer: 'Importer (sample)',
        isSample: true,
        createdAt: ago(60 * 24 * (3 + ratingIndex * 9)),
      })),
    };
  });
}

let state = seedState();

export function resetSampleWorkspace(): void {
  sampleRatings.clear();
  sampleThreads.clear();
  state = seedState();
}

export function sampleUser(role: SampleRole): UserProfile {
  return clone(USERS[role]);
}

function requireRole(role: SampleRole, allowed: readonly SampleRole[]): void {
  if (!allowed.includes(role)) {
    throw new Error('This sample workspace role cannot perform that action.');
  }
}

function visibleShipments(role: SampleRole, userId: string): StoredShipment[] {
  if (role === 'client_viewer') {
    return state.shipments.filter((item) => item.importerUserId === userId);
  }
  if (role === 'driver') {
    return state.shipments.filter((item) => item.driverUserId === userId);
  }
  if (role === 'platform_admin') {
    return state.shipments;
  }
  return state.shipments.filter((item) => item.assignedAgentId !== null);
}

function findVisibleShipment(role: SampleRole, userId: string, shipmentId: string): StoredShipment {
  const shipment = visibleShipments(role, userId).find((item) => item.id === shipmentId);
  if (!shipment) throw new Error('Sample case not found for this role.');
  return shipment;
}

function nextId(prefix: string): string {
  state.seq += 1;
  return `${prefix}-${state.seq}`;
}

function notify(eventType: string, subject: string): void {
  state.notifications.unshift({
    id: uuid(state.seq++),
    eventType,
    entityType: null,
    entityId: null,
    channel: 'mock',
    status: 'sent',
    detail: 'Sample workspace event. Nothing was sent outside this browser.',
    subject,
    createdAt: new Date().toISOString(),
  });
}

function reviewSummaryOf(review: AgentReviewSummary): AgentReviewSummary {
  return clone(review);
}

function latestReview(shipmentId: string): AgentReviewSummary | undefined {
  return state.reviews
    .filter((review) => review.shipmentId === shipmentId)
    .sort((a, b) => b.revision - a.revision)[0];
}

function checklistFor(shipment: StoredShipment) {
  const caseKind = (shipment.consignment.caseKind === 'vehicle' ? 'vehicle' : 'goods') as CaseKind;
  return personaliseChecklist(state.checklistRules, caseKind);
}

function promptsFor(shipment: StoredShipment): CompliancePrompt[] {
  const value = recordedValuation(shipment.consignment);
  return compliancePrompts({
    rules: state.checklistRules,
    caseKind: (shipment.consignment.caseKind === 'vehicle' ? 'vehicle' : 'goods') as CaseKind,
    recordedValueFormatted: value?.formatted ?? null,
  });
}

function transition(
  review: AgentReviewSummary,
  action: ImporterReviewAction,
  patch: Partial<AgentReviewSummary>,
): void {
  if (!review.allowedActions.includes(action)) {
    throw new Error(`Sample review cannot be ${action}ed in its current state.`);
  }
  review.state = patch.state ?? review.state;
  review.allowedActions = [...REVIEW_TRANSITIONS[review.state as ImporterReviewState]];
  Object.assign(review, patch, {
    allowedActions: review.allowedActions,
    updatedAt: new Date().toISOString(),
  });
}

function findReview(reviewId: string): AgentReviewSummary {
  const review = state.reviews.find((item) => item.id === reviewId);
  if (!review) throw new Error('Sample review not found.');
  return review;
}

function unconfiguredProgram(): ProgramConfigSummary {
  return {
    version: 0,
    verificationStatus: 'NEEDS_VERIFICATION',
    configuredAt: null,
    notice: PROGRAM_NOT_CONFIGURED_NOTICE,
  };
}

function requireLoyaltyAccess(role: SampleRole): void {
  requireRole(role, ['agency_owner', 'agent_staff', 'client_viewer', 'platform_admin']);
}

export const sampleApi = {
  me(role: SampleRole): Promise<UserProfile> {
    return Promise.resolve(sampleUser(role));
  },

  listShipments(role: SampleRole, userId: string): Promise<ShipmentSummary[]> {
    return Promise.resolve(visibleShipments(role, userId).map(summaryOf));
  },

  getShipment(role: SampleRole, userId: string, id: string): Promise<ShipmentDetail> {
    return Promise.resolve(detailOf(findVisibleShipment(role, userId, id)));
  },

  createCase(role: SampleRole, userId: string, input: CreateCaseInput): Promise<ShipmentSummary> {
    requireRole(role, ['client_viewer']);
    const index = state.nextCase++;
    const shipment: StoredShipment = {
      id: uuid(900 + index),
      tenantId: IMPORTER_TENANT,
      importerUserId: userId,
      reference: `ZCLR-${2000 + index}`,
      clientName: input.clientName,
      clientContact: input.clientContact,
      type: 'import',
      stage: 'docs_received',
      holdReason: null,
      origin: null,
      destination: null,
      consignment: clone(input.consignment),
      assignedAgentId: null,
      driverUserId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      events: [
        event(
          uuid(950 + index),
          null,
          'docs_received',
          'Sample case opened by importer',
          userId,
          new Date().toISOString(),
        ),
      ],
    };
    state.shipments.unshift(shipment);
    notify('case.created', `Sample case ${shipment.reference} opened`);
    return Promise.resolve(summaryOf(shipment));
  },

  updateStage(
    role: SampleRole,
    userId: string,
    id: string,
    input: { stage: ShipmentDetail['stage']; note?: string; holdReason?: string },
  ): Promise<ShipmentSummary> {
    requireRole(role, ['agency_owner', 'agent_staff', 'platform_admin']);
    const shipment = findVisibleShipment(role, userId, id);
    const fromStage = shipment.stage;
    shipment.stage = input.stage;
    shipment.holdReason =
      input.stage === 'on_hold' ? (input.holdReason ?? 'Awaiting importer') : null;
    shipment.updatedAt = new Date().toISOString();
    shipment.events.unshift(
      event(
        nextId('evt'),
        fromStage,
        input.stage,
        input.note ?? input.holdReason ?? 'Manual stage record',
        userId,
        shipment.updatedAt,
      ),
    );
    notify('shipment.stage', `Sample case ${shipment.reference} moved to ${input.stage}`);
    return Promise.resolve(summaryOf(shipment));
  },

  checkIn(
    role: SampleRole,
    userId: string,
    id: string,
    input: { borderPost: string; note?: string },
  ): Promise<ShipmentEventSummary> {
    requireRole(role, ['driver']);
    const shipment = findVisibleShipment(role, userId, id);
    const created = event(
      nextId('evt'),
      shipment.stage,
      shipment.stage,
      `Border check-in at ${input.borderPost}${input.note ? ` — ${input.note}` : ''}`,
      userId,
      new Date().toISOString(),
    );
    shipment.events.unshift(created);
    shipment.updatedAt = created.createdAt;
    notify('shipment.check_in', `Sample check-in recorded for ${shipment.reference}`);
    return Promise.resolve(clone(created));
  },

  listReviews(
    role: SampleRole,
    userId: string,
    shipmentId?: string,
  ): Promise<AgentReviewSummary[]> {
    const visibleIds = new Set(visibleShipments(role, userId).map((item) => item.id));
    return Promise.resolve(
      state.reviews
        .filter((review) => visibleIds.has(review.shipmentId))
        .filter((review) => !shipmentId || review.shipmentId === shipmentId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(reviewSummaryOf),
    );
  },

  queryReview(
    role: SampleRole,
    userId: string,
    reviewId: string,
    message: string,
  ): Promise<ReviewQueryResult> {
    const review = findReview(reviewId);
    findVisibleShipment(role, userId, review.shipmentId);
    transition(review, 'query', { state: 'queried', query: message });
    notify('review.queried', `Sample review ${review.revision} queried`);
    return Promise.resolve({
      id: review.id,
      revision: review.revision,
      state: review.state,
      query: review.query,
    });
  },

  approveReview(role: SampleRole, userId: string, reviewId: string): Promise<AgentReviewSummary> {
    const review = findReview(reviewId);
    findVisibleShipment(role, userId, review.shipmentId);
    transition(review, 'approve', {
      state: 'approved',
      query: null,
      approvedAt: new Date().toISOString(),
      approvedBy: 'sample-agent@example.com',
    });
    notify('review.approved', `Sample review ${review.revision} approved`);
    return Promise.resolve(reviewSummaryOf(review));
  },

  sendReview(
    role: SampleRole,
    userId: string,
    shipmentId: string,
    message: string,
  ): Promise<AgentReviewSummary> {
    requireRole(role, ['agency_owner', 'agent_staff', 'platform_admin']);
    findVisibleShipment(role, userId, shipmentId);
    const previousRevision = state.reviews
      .filter((item) => item.shipmentId === shipmentId)
      .reduce((max, item) => Math.max(max, item.revision), 0);
    const index = state.nextReview++;
    const review: AgentReviewSummary = {
      id: uuid(index),
      shipmentId,
      revision: previousRevision + 1,
      state: 'in_review',
      message,
      query: null,
      approvedAt: null,
      approvedBy: null,
      isStale: false,
      draftFindings: [],
      allowedActions: [...REVIEW_TRANSITIONS.in_review],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.reviews.unshift(review);
    notify('review.sent', `Sample review sent for case ${shipmentId.slice(-4)}`);
    return Promise.resolve(reviewSummaryOf(review));
  },

  reviseReview(
    role: SampleRole,
    userId: string,
    reviewId: string,
    newMessage: string,
  ): Promise<AgentReviewSummary> {
    requireRole(role, ['agency_owner', 'agent_staff', 'platform_admin']);
    const previous = findReview(reviewId);
    findVisibleShipment(role, userId, previous.shipmentId);
    transition(previous, 'revise', {
      state: previous.state === 'in_review' ? 'queried' : previous.state,
    });
    const created: AgentReviewSummary = {
      id: uuid(state.nextReview++),
      shipmentId: previous.shipmentId,
      revision: previous.revision + 1,
      state: 'draft',
      message: newMessage,
      query: null,
      approvedAt: null,
      approvedBy: null,
      isStale: false,
      draftFindings: [],
      allowedActions: [...REVIEW_TRANSITIONS.draft],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.reviews.unshift(created);
    notify('review.revised', `Sample review revision ${created.revision} created`);
    return Promise.resolve(reviewSummaryOf(created));
  },

  listNotifications(role: SampleRole, userId: string): Promise<NotificationView[]> {
    const visibleIds = new Set(visibleShipments(role, userId).map((item) => item.id));
    const visibleReviewIds = new Set(
      state.reviews
        .filter((review) => visibleIds.has(review.shipmentId))
        .map((review) => review.id),
    );
    return Promise.resolve(
      clone(
        state.notifications.filter(
          (item) =>
            !item.entityId || visibleIds.has(item.entityId) || visibleReviewIds.has(item.entityId),
        ),
      ),
    );
  },

  listGuidance(): Promise<RegistryGuidanceView[]> {
    return Promise.resolve(clone(state.guidance));
  },

  pointsMe(role: SampleRole): Promise<PointsSummary> {
    requireLoyaltyAccess(role);
    return Promise.resolve({ program: unconfiguredProgram(), balance: null, ledger: [] });
  },

  pointsLedger(_role: SampleRole): Promise<PointLedgerEntry[]> {
    return Promise.resolve([]);
  },

  referralsMe(role: SampleRole): Promise<ReferralsSummary> {
    requireLoyaltyAccess(role);
    return Promise.resolve({ program: unconfiguredProgram(), records: [] });
  },

  listInvoices(role: SampleRole, userId: string): Promise<InvoiceSummary[]> {
    const visibleIds = new Set(visibleShipments(role, userId).map((item) => item.id));
    return Promise.resolve(clone(state.invoices.filter((item) => visibleIds.has(item.shipmentId))));
  },

  recordPayment(
    role: SampleRole,
    userId: string,
    invoiceId: string,
    input: {
      amountMinor: number;
      method: string;
      reference?: string;
      paidOn: string;
      note?: string;
    },
  ): Promise<InvoiceSummary> {
    requireRole(role, ['agency_owner', 'agent_staff', 'platform_admin']);
    const invoice = state.invoices.find((item) => item.id === invoiceId);
    if (
      !invoice ||
      !visibleShipments(role, userId).some((item) => item.id === invoice.shipmentId)
    ) {
      throw new Error('Sample invoice not found for this role.');
    }
    invoice.payments.push({
      id: nextId('pay'),
      amountMinor: input.amountMinor,
      method: input.method,
      reference: input.reference ?? null,
      paidOn: input.paidOn,
      note: input.note ?? null,
    });
    invoice.amountPaidMinor += input.amountMinor;
    invoice.balanceMinor = Math.max(0, invoice.totalMinor - invoice.amountPaidMinor);
    invoice.status =
      invoice.balanceMinor === 0
        ? 'paid'
        : invoice.amountPaidMinor > 0
          ? 'partially_paid'
          : 'issued';
    notify('invoice.payment', `Sample payment recorded for ${invoice.number}`);
    return Promise.resolve(clone(invoice));
  },

  getChecklist(role: SampleRole, userId: string, caseId: string) {
    const shipment = findVisibleShipment(role, userId, caseId);
    return Promise.resolve(clone(checklistFor(shipment)));
  },

  getCaseStatus(role: SampleRole, userId: string, caseId: string): Promise<CaseStatus> {
    const shipment = findVisibleShipment(role, userId, caseId);
    const checklist = checklistFor(shipment);
    const invoice = state.invoices.find((item) => item.shipmentId === caseId);
    return Promise.resolve({
      caseId,
      answers: caseStatusAnswers({
        stage: shipment.stage,
        holdReason: shipment.holdReason,
        invoices: invoice
          ? [
              {
                number: invoice.number,
                status: invoice.status,
                currency: 'ZMW',
                balanceMinor: invoice.balanceMinor,
              },
            ]
          : [],
        missingMandatory: checklist.missingMandatory.length,
      }),
      notice:
        'Stages are recorded by your agency. Customs steps happen in ASYCUDA World; Z Clear does not assess duty or decide release.',
    });
  },

  getCaseValuation(role: SampleRole, userId: string, caseId: string): Promise<CaseValuation> {
    const shipment = findVisibleShipment(role, userId, caseId);
    const review = latestReview(caseId);
    return Promise.resolve({
      caseId,
      recorded: recordedValuation(shipment.consignment),
      notice:
        'This is the value recorded on your case, not a customs assessment. Z Clear does not decide customs value, assess duty or tax, or send anything to ZRA. Customs value is decided in ASYCUDA World.',
      review: review
        ? {
            id: review.id,
            revision: review.revision,
            state: review.state,
            query: review.query,
            allowedActions: [...review.allowedActions],
          }
        : null,
    });
  },

  getComplianceAssistant(
    role: SampleRole,
    userId: string,
    caseId: string,
  ): Promise<ComplianceAssistantResult> {
    const shipment = findVisibleShipment(role, userId, caseId);
    return Promise.resolve({
      caseId,
      prompts: promptsFor(shipment),
      wordingSource: 'fixed',
      notice: COMPLIANCE_ASSISTANT_NOTICE,
    });
  },

  requestEstimate(
    _role: SampleRole,
    _userId: string,
    _input: { hsCode: string; customsValueMinor: number; currency: 'ZMW' | 'USD' },
  ): Promise<EstimateOutcome> {
    return Promise.resolve({
      kind: 'refused',
      reason: 'no_verified_rule',
      notice: COMPLIANCE_ESTIMATE_NOTICE,
    });
  },

  listAgentProfiles(): Promise<AgentDirectoryEntry[]> {
    return Promise.resolve(clone(state.agentProfiles));
  },

  getCaseMessages(role: SampleRole, userId: string, caseId: string): Promise<CaseThread> {
    requireRole(role, ['client_viewer', 'agency_owner', 'agent_staff', 'platform_admin']);
    return Promise.resolve(threadView(role, findVisibleShipment(role, userId, caseId)));
  },

  postCaseMessage(
    role: SampleRole,
    userId: string,
    caseId: string,
    body: string,
  ): Promise<CaseThread> {
    requireRole(role, ['client_viewer', 'agency_owner', 'agent_staff', 'platform_admin']);
    const shipment = findVisibleShipment(role, userId, caseId);
    const view = threadView(role, shipment);
    if (!view.canPost) throw new Error(view.reason ?? 'This case cannot take messages yet.');
    const text = body.trim();
    if (!text) throw new Error('Write a message first.');
    if (text.length > 1000) throw new Error('Keep messages to 1,000 characters.');
    state.seq += 1;
    threadOf(shipment).push({
      id: `msg-${shipment.id}-${state.seq}`,
      author: messageAuthorOf(role),
      body: text,
      createdAt: new Date().toISOString(),
    });
    return Promise.resolve(threadView(role, shipment));
  },

  getCaseAgentRating(role: SampleRole, userId: string, caseId: string): Promise<CaseAgentRating> {
    requireRole(role, ['client_viewer']);
    return Promise.resolve(ratingView(findVisibleShipment(role, userId, caseId)));
  },

  rateAgent(
    role: SampleRole,
    userId: string,
    caseId: string,
    input: { rating: number; comment: string },
  ): Promise<CaseAgentRating> {
    requireRole(role, ['client_viewer']);
    const shipment = findVisibleShipment(role, userId, caseId);
    const view = ratingView(shipment);
    if (view.rating) throw new Error('You have already rated this case.');
    if (!view.canRate) throw new Error(view.reason ?? 'This case cannot be rated yet.');
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
      throw new Error('Choose a rating from 1 to 5.');
    }
    sampleRatings.set(shipment.id, {
      rating: input.rating,
      comment: input.comment.trim().slice(0, 500),
      createdAt: new Date().toISOString(),
    });
    notify('agent.rated', `Sample rating saved for ${shipment.reference}`);
    return Promise.resolve(ratingView(shipment));
  },

  appointAgent(
    role: SampleRole,
    userId: string,
    input: { caseId: string; agentUserId: string; consentText: string },
  ): Promise<AppointmentResult> {
    requireRole(role, ['client_viewer']);
    const shipment = findVisibleShipment(role, userId, input.caseId);
    if (!input.consentText.trim()) throw new Error('Explicit consent is required.');
    shipment.assignedAgentId = input.agentUserId;
    shipment.updatedAt = new Date().toISOString();
    notify('appointment.created', `Sample agent appointed to ${shipment.reference}`);
    return Promise.resolve({ agencyTenantId: AGENCY_TENANT, mustReauthenticate: true });
  },

  reviewLabel(state: ImporterReviewState): string {
    return IMPORTER_REVIEW_STATE_LABELS[state];
  },
};
