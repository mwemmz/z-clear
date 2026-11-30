import { describe, expect, it } from 'vitest';
import cropsConfig from '../../../../design/plates-src/crops.json';
import manifestData from './crops.manifest.json';
import { CROP_ASPECTS, cropSrcSet, getCrop } from './crops';

const manifest = manifestData as unknown as {
  aspects: Record<string, [number, number]>;
  widths: number[];
  crops: Array<{
    scene: string;
    name: string;
    variants: Array<{ width: number; bytes?: number; path: string }>;
  }>;
  budgetsBytes: Record<string, number>;
};

describe('photo crops', () => {
  it('defines every configured crop in the manifest', () => {
    expect(manifest.crops).toHaveLength(cropsConfig.crops.length);
  });

  it('includes all required aspects and widths', () => {
    expect(Object.keys(manifest.aspects).sort()).toEqual([...CROP_ASPECTS].sort());
    expect(manifest.widths).toEqual([320, 640, 960, 1280]);
  });

  it('resolves a crop by scene, name, aspect and width when built', () => {
    const variant = getCrop('1-signin', 'gate', '16:9', 640, 'pc');
    const built = manifest.crops.some((crop) => crop.variants.length > 0);
    if (!built) {
      expect(variant).toBeUndefined();
      return;
    }
    expect(variant?.path).toContain('1-signin/crop-pc-gate-16x9-640-');
    const avif = cropSrcSet('1-signin', 'gate', '16:9', 'pc')?.avif ?? '';
    expect(avif).toContain('.avif 640w');
  });

  it('keeps crop variants within configured budgets when built', () => {
    for (const crop of manifest.crops) {
      for (const variant of crop.variants) {
        if (typeof variant.bytes !== 'number') continue;
        const budget = manifest.budgetsBytes[String(variant.width)];
        expect(budget).toBeDefined();
        expect(variant.bytes, `${crop.scene}/${crop.name}/${variant.path}`).toBeLessThanOrEqual(
          budget as number,
        );
      }
    }
  });
});
