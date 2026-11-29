import { IMPORTER_STEPS } from '../app/case-copy';

/** The importer's six-step path. It is a record of work, not a customs feed. */
export function ImporterProgress({ activeIndex }: { activeIndex: number }) {
  return (
    <ol className="importer-progress" aria-label="Case progress" tabIndex={0}>
      {IMPORTER_STEPS.map((label, index) => {
        const state = index < activeIndex ? 'done' : index === activeIndex ? 'current' : 'next';
        return (
          <li
            key={label}
            data-state={state}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span aria-hidden="true">{index + 1}</span>
            <span>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
