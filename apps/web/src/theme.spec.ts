import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyTheme, initialTheme, isTheme, THEME_CHANGE_EVENT, THEME_STORAGE_KEY } from './theme';

describe('theme', () => {
  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('validates only the selectable themes', () => {
    expect(isTheme('light')).toBe(true);
    expect(isTheme('dark')).toBe(true);
    expect(isTheme('warm')).toBe(true);
    expect(isTheme('cocoa')).toBe(true);
    expect(isTheme('teal')).toBe(true);
    expect(isTheme('neon')).toBe(false);
    expect(isTheme('system')).toBe(false);
  });

  it('applies and remembers the chosen theme', () => {
    applyTheme('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(initialTheme()).toBe('dark');
  });

  it('falls back to the system theme for an old unsupported selection', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'neon');
    expect(initialTheme()).toBe('light');
  });

  it('paints a system theme without turning it into a stored choice', () => {
    applyTheme('dark', false);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(initialTheme()).toBe('light');
  });

  it('notifies every switcher when the theme changes', () => {
    const listener = vi.fn();
    window.addEventListener(THEME_CHANGE_EVENT, listener);
    applyTheme('dark');
    window.removeEventListener(THEME_CHANGE_EVENT, listener);
    expect(listener).toHaveBeenCalledOnce();
    expect(listener.mock.calls[0]?.[0]).toMatchObject({ detail: 'dark' });
  });

  it('still applies a theme when storage is blocked', () => {
    const original = window.localStorage.setItem;
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    expect(() => applyTheme('dark')).not.toThrow();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    window.localStorage.setItem = original;
    vi.restoreAllMocks();
  });
});
