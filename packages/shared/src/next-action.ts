import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from './shipment-stage';

/** Tabs and pages that a single next action can point at. */
export type NextActionTarget =
  | 'case-overview'
  | 'case-documents'
  | 'case-review'
  | 'case-payments'
  | 'case-activity'
  | 'agents'
  | 'check-in';

export type NextActionAudience = 'importer' | 'agent' | 'admin' | 'driver';

export interface NextActionContext {
  audience: NextActionAudience;
  stage: ShipmentStatus;
  holdReason?: string | null;
  assignedAgentId?: string | null;
  documentsComplete?: boolean;
  reviewWaiting?: boolean;
  paymentOutstanding?: boolean;
}

export interface NextAction {
  label: string;
  target: NextActionTarget;
  detail: string;
}

/**
 * One calm, deterministic next step for a case. It is deliberately not a
 * status engine: it reads the manual stage and the case flags already known to
 * the client and says what a person should do next. Customs decisions remain
 * in ASYCUDA World.
 */
export function nextCaseAction(context: NextActionContext): NextAction {
  const stageLabel = SHIPMENT_STATUS_LABELS[context.stage];

  if (context.audience === 'driver') {
    return {
      label: 'Record check-in',
      target: 'check-in',
      detail: `Latest manual stage: ${stageLabel}.`,
    };
  }

  if (context.stage === 'on_hold') {
    return context.audience === 'importer'
      ? {
          label: 'Ask your agent about the hold',
          target: 'case-activity',
          detail: context.holdReason ? `Hold note: ${context.holdReason}` : 'The case is on hold.',
        }
      : {
          label: 'Resolve hold note',
          target: 'case-overview',
          detail: context.holdReason ? `Hold note: ${context.holdReason}` : 'The case is on hold.',
        };
  }

  if (context.audience === 'importer') {
    if (!context.assignedAgentId) {
      return {
        label: 'Find an agent',
        target: 'agents',
        detail: 'No agent is assigned to this case yet.',
      };
    }
    if (context.reviewWaiting) {
      return {
        label: 'Review your draft',
        target: 'case-review',
        detail: `Latest manual stage: ${stageLabel}.`,
      };
    }
    if (!context.documentsComplete) {
      return {
        label: 'Add documents',
        target: 'case-documents',
        detail: 'Your agency checklist still has items to confirm.',
      };
    }
    return {
      label: 'Track progress',
      target: 'case-activity',
      detail: `Latest manual stage: ${stageLabel}.`,
    };
  }

  // Early stages are the staff review hand-off even when no draft flag is
  // supplied: the summary feed only knows the manually recorded stage.
  if (context.reviewWaiting || context.stage === 'docs_received' || context.stage === 'submitted') {
    return {
      label: 'Open review',
      target: 'case-review',
      detail: `Latest manual stage: ${stageLabel}.`,
    };
  }
  if (context.paymentOutstanding) {
    return {
      label: 'Record payment',
      target: 'case-payments',
      detail: 'An invoice has an unpaid balance in this workspace.',
    };
  }
  if (context.stage === 'duty_paid' || context.stage === 'duty_assessed') {
    return {
      label: context.stage === 'duty_paid' ? 'Record payment' : 'Update stage',
      target: context.stage === 'duty_paid' ? 'case-payments' : 'case-overview',
      detail: `Latest manual stage: ${stageLabel}.`,
    };
  }
  return {
    label: 'Update stage',
    target: 'case-overview',
    detail: `Latest manual stage: ${stageLabel}.`,
  };
}
