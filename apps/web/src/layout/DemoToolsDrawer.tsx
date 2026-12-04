import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { SAMPLE_ROLE_LABELS, SAMPLE_ROLES, type SampleRole } from '../api';
import { useWorkspace } from '../app/WorkspaceContext';

/** Sample-only drawer. Prototype controls are reachable but never primary chrome. */
export function DemoToolsDrawer() {
  const { demoToolsOpen, setDemoToolsOpen, sampleRole, loginSample, resetSample, startDemoGuide } =
    useWorkspace();
  const navigate = useNavigate();
  const asideRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!demoToolsOpen || !sampleRole) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDemoToolsOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !asideRef.current) return;
      const focusable = Array.from(
        asideRef.current.querySelectorAll<HTMLElement>(
          'button, a[href], select, [tabindex]:not([tabindex="-1"])',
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
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus();
    };
  }, [demoToolsOpen, sampleRole, setDemoToolsOpen]);

  if (!demoToolsOpen || !sampleRole) return null;

  return (
    <div className="demo-drawer__scrim" onClick={() => setDemoToolsOpen(false)}>
      <aside
        ref={asideRef}
        className="demo-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Demo tools"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="demo-drawer__header">
          <h2>Demo tools</h2>
          <button
            ref={closeRef}
            type="button"
            className="icon-button"
            aria-label="Close demo tools"
            onClick={() => setDemoToolsOpen(false)}
          >
            ×
          </button>
        </div>
        <div className="sample-toolbar" data-testid="sample-toolbar">
          <p>
            Sample data — switch the synthetic role without signing in. No network request is made.
          </p>
          <label htmlFor="sample-role">Switch sample role</label>
          <select
            id="sample-role"
            value={sampleRole}
            onChange={(event) => void loginSample(event.target.value as SampleRole, false)}
          >
            {SAMPLE_ROLES.map((role) => (
              <option key={role} value={role}>
                {SAMPLE_ROLE_LABELS[role]}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => void resetSample()}>
            Reset sample data
          </button>
        </div>
        <nav className="demo-drawer__links" aria-label="Prototype screens">
          <button type="button" onClick={() => void startDemoGuide()}>
            Start guided demo
          </button>
          <button
            type="button"
            onClick={() => {
              setDemoToolsOpen(false);
              navigate('/ussd');
            }}
          >
            Feature phone USSD
          </button>
          <button
            type="button"
            onClick={() => {
              setDemoToolsOpen(false);
              navigate('/agent-check');
            }}
          >
            Zamtel agent-assisted check
          </button>
          <button
            type="button"
            onClick={() => {
              setDemoToolsOpen(false);
              navigate('/demo');
            }}
          >
            Importer workflow mock screens
          </button>
          {import.meta.env.DEV ? <a href="/design">Design gallery</a> : null}
        </nav>
      </aside>
    </div>
  );
}
