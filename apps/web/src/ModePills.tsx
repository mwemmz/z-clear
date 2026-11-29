import { Info } from '@phosphor-icons/react';
import { StatusPill } from './ui';

interface Label {
  id: string;
  name: string;
  detail: string;
}

const LABELS: Label[] = [
  {
    id: 'real',
    name: 'Real',
    detail: 'Saved through the API by your team. A manual agency record, not a ZRA status feed.',
  },
  {
    id: 'simulated',
    name: 'Simulated',
    detail: 'Synthetic sample workspace. No network calls, no customer data and nothing filed.',
  },
  {
    id: 'mock',
    name: 'Mock',
    detail: 'Layout preview only. The controls shown there do not perform work.',
  },
  {
    id: 'roadmap',
    name: 'Roadmap',
    detail: 'Planned work that is not available in this prototype yet.',
  },
];

/** Small, keyboard-readable labels. Each pill explains what its label means. */
export function ModePills({ isSample }: { isSample: boolean }) {
  return (
    <div className="mode-pills" aria-label="Data labels">
      <StatusPill tone={isSample ? 'info' : 'success'}>
        {isSample ? 'Simulated workspace' : 'API workspace'}
      </StatusPill>
      {LABELS.map((label) => (
        <details className="mode-pill" key={label.id} data-testid={`mode-pill-${label.id}`}>
          <summary aria-label={`About the ${label.name} label`}>
            {label.name}
            <Info size={16} aria-hidden="true" />
          </summary>
          <p>{label.detail}</p>
        </details>
      ))}
    </div>
  );
}
