export interface UssdCaseSession {
  shortcode: string;
  caseReference: string;
  stage: string;
  nextStep: string;
  amountLabel: string;
  importerNumber: string;
}

export const USSD_SAMPLE_CASE: UssdCaseSession = {
  shortcode: '*384*CASE#',
  caseReference: 'ZCLR-2041',
  stage: 'Stage 3 of 7: Waiting on valuation',
  nextStep: 'Next: review agency invoice',
  amountLabel: 'Amount: K450.00 (agency invoice)',
  importerNumber: '+260 97 000 0001',
};

export function buildUssdSession(caseData: UssdCaseSession) {
  return [
    'Portlink. Enter case reference:',
    `${caseData.caseReference}. ${caseData.stage}.`,
    `${caseData.nextStep}. ${caseData.amountLabel}.`,
    'Reply 1 for SMS copy, 2 for agent counter, 0 to end.',
  ] as const;
}

export function ussdReply(caseData: UssdCaseSession, reply: string): string | null {
  if (reply === '1') return `SMS queued to ${caseData.importerNumber}. Simulated.`;
  if (reply === '2') return 'Agent counter selected. Show this case reference to an agent.';
  return null;
}
