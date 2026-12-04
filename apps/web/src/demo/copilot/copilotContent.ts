/**
 * Hardcoded, case-scoped demo copy for the Portlink Co-Pilot.
 *
 * There is no model, no network request and no tax engine here. The copy is
 * deliberately narrow: it translates the documents and draft-check errors that
 * are already visible on the case file. It never supplies a duty, VAT or tax
 * rate and always points official assessment back to ASYCUDA World.
 */

export const COPILOT_HONESTY_LABEL = 'Demo AI. Context-limited to this case. No live tax advice.';

export const COPILOT_SCOPE_FALLBACK =
  'I can only help explain the specific documents and errors on this case file.';

export type CopilotPromptId = 'draft-error' | 'advance-tax' | 'commercial-invoice';

export interface CopilotPrompt {
  id: CopilotPromptId;
  /** Short label used by the three preset chips and the contextual triggers. */
  label: string;
  /** The question shown in the chat transcript when the prompt is used. */
  question: string;
  /** The complete hardcoded answer. No model generates this text. */
  answer: string;
}

export const COPILOT_PROMPTS: readonly CopilotPrompt[] = [
  {
    id: 'draft-error',
    label: 'Explain this error',
    question: 'Explain the quantity mismatch on this draft.',
    answer:
      'This is a draft-check quantity mismatch, not a ZRA error. The draft and the case record show different quantities, so the agent should check the packing list and correct the draft before anyone approves it. Portlink has not filed anything with ZRA.',
  },
  {
    id: 'advance-tax',
    label: 'Explain this tax',
    question: 'Explain the K7,200 Advance Tax line.',
    answer:
      'K7,200 is a sample Advance Tax line from the demo cost check. It is not a ZRA assessment, a verified rate or a demand for payment. Portlink does not calculate duty, VAT or advance tax; the official amount is assessed in ASYCUDA World.',
  },
  {
    id: 'commercial-invoice',
    label: 'What is this document?',
    question: 'What is a Commercial Invoice?',
    answer:
      "A Commercial Invoice is the seller's bill for the goods. It shows the buyer, seller, goods, quantity and price. Portlink keeps it with the case file so the agent and importer can see the same document; it does not verify or file it with ZRA.",
  },
];

export function copilotPrompt(id: CopilotPromptId): CopilotPrompt {
  const prompt = COPILOT_PROMPTS.find((item) => item.id === id);
  if (!prompt) throw new Error(`Unknown co-pilot prompt: ${id}`);
  return prompt;
}
