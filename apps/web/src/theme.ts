/** Theme storage and application. Storage is best-effort on privacy-mode phones. */
export const THEMES = ['light', 'dark', 'warm', 'cocoa', 'teal'] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_STORAGE_KEY = 'zclear-theme';
export const THEME_CHANGE_EVENT = 'zclear-theme-change';

const THEME_SET: ReadonlySet<string> = new Set(THEMES);

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && THEME_SET.has(value);
}

export function storedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function initialTheme(): Theme {
  return storedTheme() ?? systemTheme();
}

/**
 * Applies the theme before React paints. Mount/sync paints never persist; only
 * an explicit choice does, so the default keeps following the OS preference.
 */
export function applyTheme(theme: Theme, persist = true): void {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.style.colorScheme =
    theme === 'dark' || theme === 'teal' ? 'dark' : 'light';
  // Apply background gradient for themes that have one (warm, cocoa).
  const bgGradient = getComputedStyle(document.documentElement)
    .getPropertyValue('--bg-gradient')
    .trim();
  if (bgGradient) {
    document.body.style.background = bgGradient;
  } else {
    document.body.style.background = '';
  }
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Theme still applies for this session when storage is blocked.
    }
  }
  window.dispatchEvent(new CustomEvent<Theme>(THEME_CHANGE_EVENT, { detail: theme }));
}
