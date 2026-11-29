/** Photo-background preference with honest, user-visible automatic overrides. */
export const PHOTO_SETTINGS = ['full', 'dim', 'off'] as const;
export type PhotoSetting = (typeof PHOTO_SETTINGS)[number];

export const PHOTO_STORAGE_KEY = 'zclear-photo-backgrounds';
export const PHOTO_CHANGE_EVENT = 'zclear-photo-change';

const PHOTO_SET: ReadonlySet<string> = new Set(PHOTO_SETTINGS);

export function isPhotoSetting(value: unknown): value is PhotoSetting {
  return typeof value === 'string' && PHOTO_SET.has(value);
}

export function storedPhotoSetting(): PhotoSetting {
  try {
    const value = window.localStorage.getItem(PHOTO_STORAGE_KEY);
    return isPhotoSetting(value) ? value : 'full';
  } catch {
    return 'full';
  }
}

export interface PhotoEnvironment {
  forcedColors: boolean;
  highContrast: boolean;
  saveData: boolean;
  reducedTransparency: boolean;
}

function mediaMatches(query: string): boolean {
  try {
    return window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

export function photoEnvironment(): PhotoEnvironment {
  return {
    forcedColors: mediaMatches('(forced-colors: active)'),
    highContrast: mediaMatches('(prefers-contrast: more)'),
    // Save-Data is an extension to Navigator in some browsers.
    saveData:
      'connection' in navigator &&
      Boolean(
        (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
      ),
    reducedTransparency: mediaMatches('(prefers-reduced-transparency: reduce)'),
  };
}

export type PhotoOverrideReason =
  'forced-colors' | 'prefers-contrast' | 'save-data' | 'prefers-reduced-transparency' | null;

export function photoOverride(environment: PhotoEnvironment): {
  setting: PhotoSetting;
  reason: PhotoOverrideReason;
} {
  if (environment.forcedColors) return { setting: 'off', reason: 'forced-colors' };
  if (environment.highContrast) return { setting: 'off', reason: 'prefers-contrast' };
  if (environment.saveData) return { setting: 'off', reason: 'save-data' };
  if (environment.reducedTransparency)
    return { setting: 'dim', reason: 'prefers-reduced-transparency' };
  return { setting: 'full', reason: null };
}

export function effectivePhotoSetting(
  stored: PhotoSetting,
  environment: PhotoEnvironment = photoEnvironment(),
): { setting: PhotoSetting; reason: PhotoOverrideReason } {
  const override = photoOverride(environment);
  if (override.reason) return override;
  return { setting: stored, reason: null };
}

export function applyPhotoSetting(setting: PhotoSetting, persist = true): void {
  if (persist) {
    try {
      window.localStorage.setItem(PHOTO_STORAGE_KEY, setting);
    } catch {
      // Preference still applies for this session when storage is blocked.
    }
  }
  // Keep the DOM attribute honest when an automatic override is active; the
  // event still carries the stored choice so the control can show what the
  // person selected.
  const effective = effectivePhotoSetting(setting);
  document.documentElement.setAttribute('data-photo', effective.setting);
  window.dispatchEvent(new CustomEvent<PhotoSetting>(PHOTO_CHANGE_EVENT, { detail: setting }));
}
