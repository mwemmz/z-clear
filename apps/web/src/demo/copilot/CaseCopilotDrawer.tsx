import { ShieldCheck, X } from '@phosphor-icons/react';
import { useEffect, useRef } from 'react';
import { useCopilot } from './CopilotContext';
import { COPILOT_HONESTY_LABEL, COPILOT_PROMPTS, COPILOT_SCOPE_FALLBACK } from './copilotContent';

/**
 * A slim, demo-only co-pilot. Every reply is hardcoded in `copilotContent.ts`;
 * the drawer never calls a model, a network endpoint or a tax engine. Free
 * text is intentionally disabled so the demo cannot drift into general advice.
 */
export function CaseCopilotDrawer() {
  const { open, messages, activePromptId, ask, closeCopilot } = useCopilot();
  const asideRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeCopilot();
        return;
      }
      if (event.key !== 'Tab' || !asideRef.current) return;
      const focusable = Array.from(
        asideRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previous?.focus();
    };
  }, [closeCopilot, open]);

  useEffect(() => {
    if (!open) return;
    const transcript = transcriptRef.current;
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }, [messages, open]);

  if (!open) return null;

  return (
    <div className="copilot-scrim" onMouseDown={closeCopilot}>
      <aside
        ref={asideRef}
        className="copilot"
        role="dialog"
        aria-modal="true"
        aria-labelledby="copilot-title"
        data-testid="copilot-drawer"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="copilot__header">
          <div>
            <p className="eyebrow">Ask Portlink</p>
            <h2 id="copilot-title">Portlink Co-Pilot</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="copilot__close"
            aria-label="Close co-pilot"
            onClick={closeCopilot}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <p className="copilot__honesty" data-testid="copilot-honesty">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>{COPILOT_HONESTY_LABEL}</span>
        </p>

        <div
          ref={transcriptRef}
          className="copilot__transcript"
          role="log"
          aria-live="polite"
          aria-label="Co-pilot replies"
          data-testid="copilot-transcript"
        >
          {messages.length === 0 ? (
            <div className="copilot__empty">
              <strong>What this can explain</strong>
              <p>
                Draft-check errors, the sample cost line and documents already on this case file.
                Choose one of the three questions below.
              </p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`copilot__message copilot__message--${message.author}`}
                data-testid={message.promptId ? `copilot-answer-${message.promptId}` : undefined}
              >
                <span className="copilot__author">
                  {message.author === 'copilot' ? 'Portlink Co-Pilot' : 'You asked'}
                </span>
                <p>{message.text}</p>
              </div>
            ))
          )}
        </div>

        <div className="copilot__chips" role="group" aria-label="Demo questions">
          {COPILOT_PROMPTS.map((prompt) => (
            <button
              key={prompt.id}
              type="button"
              className="copilot__chip"
              data-testid={`copilot-chip-${prompt.id}`}
              aria-pressed={activePromptId === prompt.id}
              onClick={() => ask(prompt.id)}
            >
              {prompt.label}
            </button>
          ))}
        </div>

        <div className="copilot__input">
          <label className="sr-only" htmlFor="copilot-input">
            Ask Portlink
          </label>
          <input
            id="copilot-input"
            type="text"
            placeholder="Free typing is off in this demo"
            disabled
          />
          <span className="copilot__input-note">Preset questions only</span>
        </div>

        <p className="copilot__fallback" data-testid="copilot-fallback">
          {COPILOT_SCOPE_FALLBACK}
        </p>
      </aside>
    </div>
  );
}
