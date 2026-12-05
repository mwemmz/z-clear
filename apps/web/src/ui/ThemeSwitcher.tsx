import { Coffee, Moon, Sun, SunHorizon, Waves } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import {
  applyTheme,
  initialTheme,
  isTheme,
  storedTheme,
  THEME_CHANGE_EVENT,
  type Theme,
} from '../theme';

const OPTIONS: Array<{ value: Theme; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'warm', label: 'Warm', icon: SunHorizon },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'cocoa', label: 'Cocoa', icon: Coffee },
  { value: 'teal', label: 'Teal', icon: Waves },
];

interface Props {
  compact?: boolean;
}

/** Two-option control used in the header menu and the profile section. */
export function ThemeSwitcher({ compact = false }: Props) {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    // Painting the initial/system theme must not become a stored choice.
    applyTheme(theme, false);
  }, [theme]);

  useEffect(() => {
    // Header, profile and gallery controls stay in sync without a store.
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      if (isTheme(detail)) setTheme(detail);
    };
    window.addEventListener(THEME_CHANGE_EVENT, sync);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, sync);
  }, []);

  useEffect(() => {
    if (storedTheme()) return;
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media?.addEventListener) return;
    const followSystem = (event: MediaQueryListEvent) => setTheme(event.matches ? 'dark' : 'light');
    media.addEventListener('change', followSystem);
    return () => media.removeEventListener('change', followSystem);
  }, []);

  return (
    <div
      className={`theme-switcher${compact ? ' theme-switcher--compact' : ''}`}
      role="group"
      aria-label="Colour theme"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          className="theme-switcher__option"
          aria-pressed={theme === value}
          onClick={() => {
            setTheme(value);
            applyTheme(value);
          }}
        >
          {compact ? (
            <Icon size={16} aria-hidden="true" />
          ) : (
            <span className="theme-switcher__preview" data-theme={value} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
          {compact ? <span className="sr-only">{label}</span> : <span>{label}</span>}
        </button>
      ))}
    </div>
  );
}
