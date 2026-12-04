import { Sparkle } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useCopilotOptional } from './CopilotContext';
import type { CopilotPromptId } from './copilotContent';

interface Props {
  promptId: CopilotPromptId;
  children: ReactNode;
  className?: string;
}

/**
 * A contextual entry point into the demo co-pilot. It renders nothing outside
 * a CopilotProvider, so shared screens and design galleries stay unchanged.
 */
export function CopilotTrigger({ promptId, children, className = '' }: Props) {
  const copilot = useCopilotOptional();
  if (!copilot) return null;

  return (
    <button
      type="button"
      className={`copilot-trigger${className ? ` ${className}` : ''}`}
      data-testid={`copilot-trigger-${promptId}`}
      onClick={() => copilot.ask(promptId)}
    >
      <Sparkle size={16} aria-hidden="true" />
      <span>{children}</span>
    </button>
  );
}
