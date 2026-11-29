import { Cards, House, Plus, UserCircle } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Button } from './ui';

interface Props {
  view: string;
  secondaryLabel: string;
  secondaryIcon?: ReactNode;
  newLabel: string;
  onHome: () => void;
  onCases: () => void;
  onNew: () => void;
  onSecondary: () => void;
  onProfile: () => void;
}

/** Phone navigation: one row, with the single creation action raised in the middle. */
export function BottomNav({
  view,
  secondaryLabel,
  secondaryIcon,
  newLabel,
  onHome,
  onCases,
  onNew,
  onSecondary,
  onProfile,
}: Props) {
  return (
    <nav className="bottom-nav" data-testid="bottom-nav" aria-label="Phone navigation">
      <button
        type="button"
        className="bottom-nav__item"
        aria-current={view === 'home' ? 'page' : undefined}
        onClick={onHome}
      >
        <House size={24} weight={view === 'home' ? 'fill' : undefined} aria-hidden="true" />
        Home
      </button>
      <button
        type="button"
        className="bottom-nav__item"
        aria-current={view === 'cases' ? 'page' : undefined}
        onClick={onCases}
      >
        <Cards size={24} aria-hidden="true" />
        Cases
      </button>
      <Button
        variant="nav-new"
        className="bottom-nav__item--new"
        aria-label={newLabel}
        onClick={onNew}
      >
        <Plus size={24} weight="bold" aria-hidden="true" />
        <span>{newLabel}</span>
      </Button>
      <button
        type="button"
        className="bottom-nav__item"
        aria-current={view === 'agents' ? 'page' : undefined}
        onClick={onSecondary}
      >
        {secondaryIcon}
        {secondaryLabel}
      </button>
      <button
        type="button"
        className="bottom-nav__item"
        aria-current={view === 'profile' ? 'page' : undefined}
        onClick={onProfile}
      >
        <UserCircle size={24} aria-hidden="true" />
        Profile
      </button>
    </nav>
  );
}
