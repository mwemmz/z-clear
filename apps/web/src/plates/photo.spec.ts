import { describe, expect, it } from 'vitest';
import { effectivePhotoSetting, isPhotoSetting, photoOverride } from './photo';

describe('photo setting', () => {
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
});
