import { Cards, House, UserCircle } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

export type AppView = 'home' | 'cases' | 'agents' | 'profile' | 'status';

interface Props {
  view: AppView;
  onHome: () => void;
  onCases: () => void;
  onProfile: () => void;
}

interface NavItem {
  label: string;
  icon: ReactNode;
  current: boolean;
  onSelect: () => void;
}

/** The only desktop navigation. It sits beside the content, never above it. */
export function ShellChrome({ view, onHome, onCases, onProfile }: Props) {
  const items: NavItem[] = [
    {
      label: 'Home',
      icon: <House size={20} aria-hidden="true" />,
      current: view === 'home' || view === 'agents',
      onSelect: onHome,
    },
    {
      label: 'Cases',
      icon: <Cards size={20} aria-hidden="true" />,
      current: view === 'cases',
      onSelect: onCases,
    },
    {
      label: 'Profile',
      icon: <UserCircle size={20} aria-hidden="true" />,
      current: view === 'profile' || view === 'status',
      onSelect: onProfile,
    },
  ];

  return (
    <aside className="app-rail" data-testid="app-rail" aria-label="Primary navigation">
      <nav className="app-rail__nav" aria-label="Workspace sections">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-label={item.label}
            aria-current={item.current ? 'page' : undefined}
            onClick={item.onSelect}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
