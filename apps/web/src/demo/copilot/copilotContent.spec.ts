import { describe, expect, it } from 'vitest';
import {
  COPILOT_HONESTY_LABEL,
  COPILOT_PROMPTS,
  COPILOT_SCOPE_FALLBACK,
  copilotPrompt,
} from './copilotContent';

describe('co-pilot content', () => {
  it('offers exactly the three preset, case-limited questions', () => {
    expect(COPILOT_PROMPTS.map((prompt) => prompt.id)).toEqual([
      'draft-error',
      'advance-tax',
      'commercial-invoice',
    ]);
    expect(COPILOT_PROMPTS.map((prompt) => prompt.label)).toEqual([
      'Explain this error',
      'Explain this tax',
      'What is this document?',
    ]);
  });

  it('keeps the honesty label and scope fallback exact', () => {
    expect(COPILOT_HONESTY_LABEL).toBe(
      'Demo AI. Context-limited to this case. No live tax advice.',
    );
    expect(COPILOT_SCOPE_FALLBACK).toBe(
      'I can only help explain the specific documents and errors on this case file.',
    );
  });

  it('never presents a sample tax line as a ZRA assessment', () => {
    const answer = copilotPrompt('advance-tax').answer;
    expect(answer).toContain('K7,200');
    expect(answer).toContain('sample');
    expect(answer).toContain('not a ZRA assessment');
    expect(answer).toContain('ASYCUDA World');
  });

  it('keeps the draft-error answer inside Portlink scope', () => {
    const answer = copilotPrompt('draft-error').answer;
    expect(answer).toContain('draft-check');
    expect(answer).toContain('not a ZRA error');
    expect(answer).toContain('has not filed anything with ZRA');
  });
});
