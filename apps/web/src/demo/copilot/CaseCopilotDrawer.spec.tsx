import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CaseCopilotDrawer } from './CaseCopilotDrawer';
import { CopilotProvider } from './CopilotContext';
import { CopilotTrigger } from './CopilotTrigger';
import { COPILOT_HONESTY_LABEL, COPILOT_PROMPTS, COPILOT_SCOPE_FALLBACK } from './copilotContent';

function renderCopilot() {
  return render(
    <CopilotProvider>
      <CopilotTrigger promptId="draft-error">Explain this error</CopilotTrigger>
      <CaseCopilotDrawer />
    </CopilotProvider>,
  );
}

describe('Portlink Co-Pilot drawer', () => {
  it('is closed until a contextual trigger asks for help', () => {
    renderCopilot();
    expect(screen.queryByTestId('copilot-drawer')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Explain this error' }));
    expect(screen.getByTestId('copilot-drawer')).toBeInTheDocument();
  });

  it('always shows the honesty label and the scope fallback', () => {
    renderCopilot();
    fireEvent.click(screen.getByRole('button', { name: 'Explain this error' }));

    expect(screen.getByTestId('copilot-honesty')).toHaveTextContent(COPILOT_HONESTY_LABEL);
    expect(screen.getByTestId('copilot-fallback')).toHaveTextContent(COPILOT_SCOPE_FALLBACK);
    expect(screen.getByLabelText('Ask Portlink')).toBeDisabled();
    expect(screen.getByRole('heading', { name: 'Portlink Co-Pilot' })).toBeInTheDocument();
  });

  it('reveals the matching hardcoded answer for each preset chip', () => {
    renderCopilot();
    fireEvent.click(screen.getByRole('button', { name: 'Explain this error' }));

    for (const prompt of COPILOT_PROMPTS) {
      fireEvent.click(screen.getByTestId(`copilot-chip-${prompt.id}`));
      expect(screen.getAllByTestId(`copilot-answer-${prompt.id}`).at(-1)).toHaveTextContent(
        prompt.answer,
      );
    }
  });

  it('closes from the close control and returns focus to the trigger', () => {
    renderCopilot();
    const trigger = screen.getByRole('button', { name: 'Explain this error' });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Close co-pilot' }));

    expect(screen.queryByTestId('copilot-drawer')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('renders no trigger outside a copilot provider', () => {
    render(<CopilotTrigger promptId="draft-error">Explain this error</CopilotTrigger>);
    expect(screen.queryByRole('button', { name: 'Explain this error' })).not.toBeInTheDocument();
  });
});
