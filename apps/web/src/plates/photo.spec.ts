import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyPhotoSetting,
  effectivePhotoSetting,
  isPhotoSetting,
  PHOTO_CHANGE_EVENT,
  PHOTO_STORAGE_KEY,
  photoOverride,
  storedPhotoSetting,
} from './photo';

describe('photo setting', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-photo');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('data-photo');
  });

  it('validates only the three declared choices', () => {
    expect(isPhotoSetting('full')).toBe(true);
    expect(isPhotoSetting('dim')).toBe(true);
    expect(isPhotoSetting('off')).toBe(true);
    expect(isPhotoSetting('auto')).toBe(false);
    expect(isPhotoSetting(null)).toBe(false);
  });

  it('turns photos off for forced colours, high contrast and Save-Data', () => {
    const base = {
      forcedColors: false,
      highContrast: false,
      saveData: false,
      reducedTransparency: false,
    };
    expect(photoOverride({ ...base, forcedColors: true })).toEqual({
      setting: 'off',
      reason: 'forced-colors',
    });
    expect(photoOverride({ ...base, highContrast: true })).toEqual({
      setting: 'off',
      reason: 'prefers-contrast',
    });
    expect(photoOverride({ ...base, saveData: true })).toEqual({
      setting: 'off',
      reason: 'save-data',
    });
  });

  it('dims for reduced transparency and reports the reason', () => {
    expect(
      photoOverride({
        forcedColors: false,
        highContrast: false,
        saveData: false,
        reducedTransparency: true,
      }),
    ).toEqual({ setting: 'dim', reason: 'prefers-reduced-transparency' });
  });

  it('keeps the stored choice when no override applies', () => {
    const environment = {
      forcedColors: false,
      highContrast: false,
      saveData: false,
      reducedTransparency: false,
    };
    expect(effectivePhotoSetting('dim', environment)).toEqual({ setting: 'dim', reason: null });
    expect(effectivePhotoSetting('off', environment)).toEqual({ setting: 'off', reason: null });
  });

  it('persists a valid choice, broadcasts it and sets the DOM hint', () => {
    const listener = vi.fn();
    window.addEventListener(PHOTO_CHANGE_EVENT, listener);
    applyPhotoSetting('dim');
    expect(window.localStorage.getItem(PHOTO_STORAGE_KEY)).toBe('dim');
    expect(storedPhotoSetting()).toBe('dim');
    expect(document.documentElement.getAttribute('data-photo')).toBe('dim');
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ detail: 'dim' }));
    window.removeEventListener(PHOTO_CHANGE_EVENT, listener);
  });

  it('does not persist when the caller asks for session-only application', () => {
    applyPhotoSetting('off', false);
    expect(window.localStorage.getItem(PHOTO_STORAGE_KEY)).toBeNull();
    expect(document.documentElement.getAttribute('data-photo')).toBe('off');
  });

  it('falls back to Full for invalid or unreadable storage', () => {
    window.localStorage.setItem(PHOTO_STORAGE_KEY, 'auto');
    expect(storedPhotoSetting()).toBe('full');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    expect(storedPhotoSetting()).toBe('full');
  });

  it('keeps the DOM hint honest when an override is active', () => {
    if (!window.matchMedia) {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: () => ({ matches: false }) as unknown as MediaQueryList,
      });
    }
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: query.includes('forced-colors'),
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    );
    applyPhotoSetting('full');
    expect(window.localStorage.getItem(PHOTO_STORAGE_KEY)).toBe('full');
    expect(document.documentElement.getAttribute('data-photo')).toBe('off');
  });
});
