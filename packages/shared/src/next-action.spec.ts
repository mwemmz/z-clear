import { describe, expect, it } from 'vitest';
import { nextCaseAction } from './next-action';

describe('nextCaseAction', () => {
  it('gives a held case one attention action for staff and one for the importer', () => {
    expect(
      nextCaseAction({ audience: 'agent', stage: 'on_hold', holdReason: 'Invoice query' }),
    ).toMatchObject({ label: 'Resolve hold note', target: 'case-overview' });
    expect(
      nextCaseAction({ audience: 'importer', stage: 'on_hold', holdReason: 'Invoice query' }),
    ).toMatchObject({ label: 'Ask your agent about the hold', target: 'case-activity' });
  });

  it('walks an importer from agent appointment to documents, review and tracking', () => {
    expect(nextCaseAction({ audience: 'importer', stage: 'docs_received' })).toMatchObject({
      label: 'Find an agent',
      target: 'agents',
    });
    expect(
      nextCaseAction({
        audience: 'importer',
        stage: 'docs_received',
        assignedAgentId: 'a1',
        documentsComplete: false,
      }),
    ).toMatchObject({ label: 'Add documents', target: 'case-documents' });
    expect(
      nextCaseAction({
        audience: 'importer',
        stage: 'submitted',
        assignedAgentId: 'a1',
        reviewWaiting: true,
      }),
    ).toMatchObject({ label: 'Review your draft', target: 'case-review' });
    expect(
      nextCaseAction({
        audience: 'importer',
        stage: 'in_transit',
        assignedAgentId: 'a1',
        documentsComplete: true,
      }),
    ).toMatchObject({ label: 'Track progress', target: 'case-activity' });
  });

  it('gives agents one review, payment or stage action', () => {
    expect(nextCaseAction({ audience: 'agent', stage: 'docs_received' })).toMatchObject({
      label: 'Open review',
      target: 'case-review',
    });
    expect(nextCaseAction({ audience: 'agent', stage: 'duty_assessed' })).toMatchObject({
      label: 'Update stage',
      target: 'case-overview',
    });
    expect(nextCaseAction({ audience: 'agent', stage: 'duty_paid' })).toMatchObject({
      label: 'Record payment',
      target: 'case-payments',
    });
    expect(
      nextCaseAction({ audience: 'agent', stage: 'delivered', paymentOutstanding: true }),
    ).toMatchObject({ label: 'Record payment', target: 'case-payments' });
  });

  it('keeps the driver on a single check-in action', () => {
    expect(nextCaseAction({ audience: 'driver', stage: 'in_transit' })).toMatchObject({
      label: 'Record check-in',
      target: 'check-in',
    });
  });
});
