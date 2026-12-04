import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SAMPLE_ROLE_LABELS, type SampleRole } from '../api';
import { caseLink, useWorkspace } from '../app/WorkspaceContext';
import { Button } from '../ui';
import {
  DEMO_BUDGET_SECONDS,
  DEMO_LENS_LABELS,
  DEMO_STEPS,
  DEMO_TOTAL_SECONDS,
  formatStepBudget,
} from './demoSteps';

/**
 * Guided nine-step demo with a presenter mode.
 *
 * The stepper drives sample-workspace routes only; it never calls a live API
 * and never claims to. Steps that need a different synthetic role call
 * `loginSample(role, false)`, which keeps the accumulated sample data.
 */
export function DemoGuide() {
  const {
    demoGuideOpen,
    closeDemoGuide,
    sampleRole,
    dataRole,
    loginSample,
    resetSample,
    shipments,
    selectCase,
  } = useWorkspace();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [generation, setGeneration] = useState(0);
  const [presenting, setPresenting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const activatedRef = useRef(-1);
  const indexRef = useRef(index);
  const pendingRoleRef = useRef<SampleRole | null>(null);

  const step = DEMO_STEPS[index]!;
  indexRef.current = index;

  // Put the browser on the screen for this step, switching the synthetic role
  // first when the step needs a different one. `activatedRef` makes each step
  // navigate once, so a presenter can scroll or open a panel without being
  // pulled back on the next render.
  useEffect(() => {
    if (!demoGuideOpen || !sampleRole) return;
    if (activatedRef.current === index) return;
    if (sampleRole !== step.role) {
      if (pendingRoleRef.current === step.role) return;
      pendingRoleRef.current = step.role;
      const requestedIndex = index;
      void loginSample(step.role, false).then((result) => {
        pendingRoleRef.current = null;
        if (!result || indexRef.current !== requestedIndex || step.tab) return;
        activatedRef.current = requestedIndex;
        navigate(step.path);
      });
      return;
    }
    if (dataRole !== step.role) return;

    const unassigned =
      step.pick === 'unassigned' ? shipments.find((item) => !item.assignedAgentId) : undefined;
    const caseId = unassigned?.id ?? shipments[0]?.id;
    if (step.tab && !caseId) return;

    activatedRef.current = index;
    if (step.pick === 'unassigned') {
      if (unassigned) selectCase(unassigned.id);
      else navigate('/cases');
      return;
    }
    if (step.tab && caseId) {
      navigate(caseLink(caseId, step.tab));
      return;
    }
    navigate(step.path);
  }, [
    dataRole,
    demoGuideOpen,
    generation,
    index,
    loginSample,
    navigate,
    sampleRole,
    selectCase,
    shipments,
    step.pick,
    step.role,
    step.tab,
    step.path,
  ]);

  // Presentation mode quiets the app chrome so the audience keeps its eyes on
  // the guided screen and the spoken line.
  useEffect(() => {
    if (!presenting) return;
    document.body.dataset.presenting = 'true';
    return () => {
      delete document.body.dataset.presenting;
    };
  }, [presenting]);

  const goNext = useCallback(() => {
    setIndex((value) => Math.min(value + 1, DEMO_STEPS.length - 1));
  }, []);
  const goPrev = useCallback(() => {
    setIndex((value) => Math.max(value - 1, 0));
  }, []);
  const jumpTo = useCallback((next: number) => {
    activatedRef.current = -1;
    setIndex(next);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'Escape' && presenting) {
        setPresenting(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, presenting]);

  const handleReset = useCallback(async () => {
    setResetting(true);
    try {
      await resetSample();
      activatedRef.current = -1;
      pendingRoleRef.current = null;
      setIndex(0);
      setGeneration((value) => value + 1);
    } finally {
      setResetting(false);
    }
  }, [resetSample]);

  const last = index === DEMO_STEPS.length - 1;

  return (
    <section
      className={`demo-guide${presenting ? ' demo-guide--present' : ''}`}
      aria-label="Guided demo"
      data-testid="demo-guide"
      data-step={index + 1}
    >
      <header className="demo-guide__header">
        <div>
          <p className="eyebrow">Guided demo · sample workspace</p>
          <h2>{step.title}</h2>
        </div>
        <p className="demo-guide__count" data-testid="demo-step-count">
          Step {index + 1} of {DEMO_STEPS.length}
        </p>
      </header>

      <p className="demo-guide__meta">
        <span>{SAMPLE_ROLE_LABELS[step.role]}</span>
        <span>{step.onScreen}</span>
        <span>{formatStepBudget(step.seconds)} budget</span>
        <span className={`badge badge--${step.lens === 'real' ? 'ok' : 'warn'}`}>
          {DEMO_LENS_LABELS[step.lens]}
        </span>
      </p>

      <p className="demo-guide__narration" aria-live="polite" data-testid="demo-narration">
        {step.narration}
      </p>

      <div
        className="demo-guide__progress"
        role="progressbar"
        aria-label="Demo progress"
        aria-valuemin={1}
        aria-valuemax={DEMO_STEPS.length}
        aria-valuenow={index + 1}
      >
        <span style={{ transform: `scaleX(${(index + 1) / DEMO_STEPS.length})` }} />
      </div>

      <ol className="demo-guide__dots" aria-label="Demo steps">
        {DEMO_STEPS.map((item, dot) => (
          <li key={item.id}>
            <button
              type="button"
              aria-label={`Go to step ${dot + 1}: ${item.title}`}
              aria-current={dot === index ? 'step' : undefined}
              onClick={() => jumpTo(dot)}
            >
              {dot + 1}
            </button>
          </li>
        ))}
      </ol>

      <div className="demo-guide__actions">
        <Button variant="secondary" onClick={goPrev} disabled={index === 0}>
          Back
        </Button>
        {last ? (
          <Button variant="primary" onClick={closeDemoGuide}>
            Finish demo
          </Button>
        ) : (
          <Button variant="primary" onClick={goNext}>
            Next step
          </Button>
        )}
      </div>

      <footer className="demo-guide__footer">
        <button
          type="button"
          aria-pressed={presenting}
          onClick={() => setPresenting((value) => !value)}
        >
          {presenting ? 'Exit presentation mode' : 'Presentation mode'}
        </button>
        <button type="button" onClick={() => void handleReset()} disabled={resetting}>
          {resetting ? 'Resetting…' : 'Reset demo'}
        </button>
        <button type="button" onClick={closeDemoGuide}>
          Exit demo
        </button>
        <span className="demo-guide__budget">
          {formatStepBudget(DEMO_TOTAL_SECONDS)} of {formatStepBudget(DEMO_BUDGET_SECONDS)}
        </span>
      </footer>
    </section>
  );
}
