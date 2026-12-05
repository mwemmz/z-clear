import { useEffect, useState } from 'react';
import {
  applyTheme,
  initialTheme,
  isTheme,
  THEME_CHANGE_EVENT,
  THEMES,
  type Theme,
} from '../theme';

const LABELS: Record<Theme, string> = { light: 'Light', warm: 'Warm', dark: 'Dark' };

/** Round colour swatches in the top bar; the full labelled control lives in Profile. */
export function ThemeSwatches() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      if (isTheme(detail)) setTheme(detail);
    };
    window.addEventListener(THEME_CHANGE_EVENT, sync);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, sync);
  }, []);

  return (
    <div className="theme-swatches" role="group" aria-label="Theme swatches">
      {THEMES.map((value) => (
        <button
          key={value}
          type="button"
          className="theme-swatches__swatch"
          data-swatch={value}
          aria-label={`${LABELS[value]} theme`}
          aria-pressed={theme === value}
          title={LABELS[value]}
          onClick={() => {
            setTheme(value);
            applyTheme(value);
          }}
        />
      ))}
    </div>
  );
}
