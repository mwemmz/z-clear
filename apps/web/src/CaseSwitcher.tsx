import { CaretDown } from '@phosphor-icons/react';

export interface SwitchableCase {
  id: string;
  reference: string;
  stageLabel: string;
}

interface Props {
  cases: SwitchableCase[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

/** The case selector lives in the top bar so the detail column never loses width. */
export function CaseSwitcher({ cases, activeId, onSelect }: Props) {
  return (
    <div className="case-switcher" data-testid="case-switcher">
      <label htmlFor="case-switcher-select" className="case-switcher__label">
        Case
      </label>
      <div className="case-switcher__control">
        <select
          id="case-switcher-select"
          value={activeId ?? ''}
          onChange={(event) => onSelect(event.target.value)}
          aria-label="Choose a case"
        >
          {cases.length === 0 ? (
            <option value="">No cases available</option>
          ) : (
            cases.map((item) => (
              <option key={item.id} value={item.id}>
                {item.reference} · {item.stageLabel}
              </option>
            ))
          )}
        </select>
        <CaretDown size={16} aria-hidden="true" />
      </div>
    </div>
  );
}
