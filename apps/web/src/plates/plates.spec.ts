import { resolve } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import sourceMapData from '../../../../design/plates-src/source-map.json';
import fullManifestData from './plates.manifest.json';
import {
  fallbackSrc,
  getPlate,
  platesManifest,
  selectPlate,
  srcSetFor,
  variantAtLeast,
  variantsFor,
} from './plates';

describe('plate source map', () => {
  type SourceMap = {
    scenes: Array<{
      scene: string;
      pc: { file: string };
      mobile: { file: string };
    }>;
    orientationRules: {
      pc: { minAspectRatio: number };
      mobile: { maxAspectRatio: number };
    };
  };
  const sourceMap = sourceMapData as SourceMap;
  const originalDir = resolve(process.cwd(), '..', '..', 'design', 'plates-src', 'originals');

  it('maps the reviewed scene and viewport pairing without reuse', () => {
    expect(sourceMap.scenes.map((entry) => entry.scene)).toEqual([
      '1-signin',
      '2-dashboard',
      '3-route',
      '4-documents',
      '5-checkin',
      '6-empty',
      '7-success',
    ]);
    const files = sourceMap.scenes.flatMap((entry) => [entry.pc.file, entry.mobile.file]);
    expect(files).toHaveLength(14);
    expect(new Set(files).size).toBe(14);
  });

  it('keeps every PC source landscape and every mobile source portrait', async () => {
    for (const entry of sourceMap.scenes) {
      for (const viewportClass of ['pc', 'mobile'] as const) {
        const file = entry[viewportClass].file;
        const { width, height } = await sharp(resolve(originalDir, file)).metadata();
        const ratio = width / height;
        if (viewportClass === 'pc') {
          expect(ratio, `${file} must be landscape`).toBeGreaterThanOrEqual(
            sourceMap.orientationRules.pc.minAspectRatio,
          );
        } else {
          expect(ratio, `${file} must be portrait`).toBeLessThanOrEqual(
            sourceMap.orientationRules.mobile.maxAspectRatio,
          );
        }
      }
    }
  });

  it('records the same original in the generated manifest', () => {
    const full = fullManifestData as unknown as {
      plates: Record<string, { original: string }>;
    };
    for (const entry of sourceMap.scenes) {
      for (const viewportClass of ['pc', 'mobile'] as const) {
        const key = `light_${entry.scene}_${viewportClass}`;
        expect(full.plates[key]!.original).toBe(
          `design/plates-src/originals/${entry[viewportClass].file}`,
        );
      }
    }
  });
});

describe('plate manifest', () => {
  it('contains every theme, scene and viewport class', () => {
    expect(Object.keys(platesManifest.plates)).toHaveLength(42);
    for (const theme of ['light', 'dark', 'cocoa'] as const) {
      for (const scene of [
        '1-signin',
        '2-dashboard',
        '3-route',
        '4-documents',
        '5-checkin',
        '6-empty',
        '7-success',
      ] as const) {
        for (const viewportClass of ['pc', 'mobile'] as const) {
          expect(getPlate(theme, scene, viewportClass)).toBeDefined();
        }
      }
    }
  });

  it('records honest provenance and no live-imagery claims', () => {
    expect(platesManifest.version).toBe(1);
    const full = fullManifestData as unknown as { $comment: string };
    expect(full.$comment).toContain('AI-generated illustrations');
    expect(full.$comment).toContain('Not real locations');
  });

  it('has responsive variants, a placeholder and zone statistics', () => {
    const full = fullManifestData as unknown as {
      plates: Record<
        string,
        {
          zoneLuminance: Record<
            string,
            { mean: number; p05: number; p95: number; rmsContrast: number }
          >;
          largestServedBytes: number;
        }
      >;
    };
    for (const [key, plate] of Object.entries(platesManifest.plates)) {
      expect(plate.variants).toHaveLength(9);
      expect(plate.placeholder).toMatch(/^data:image\/webp;base64,/);
      expect(plate.dominantColour).toMatch(/^#[0-9a-f]{6}$/);
      expect(plate.widths).toEqual(
        plate.viewportClass === 'pc' ? [1280, 1920, 2560] : [750, 1080, 1440],
      );
      const zones = Object.values(full.plates[key]!.zoneLuminance);
      expect(zones.length).toBeGreaterThan(0);
      for (const zone of zones) {
        expect(zone.mean).toBeGreaterThanOrEqual(0);
        expect(zone.p95).toBeGreaterThanOrEqual(zone.p05);
      }
    }
  });

  it('records subject-zone RMS contrast and keeps every graded plate visible', () => {
    const full = fullManifestData as unknown as {
      plates: Record<
        string,
        {
          subjectZone: {
            original: { rmsContrast: number };
            graded: { mean: number; p05: number; p95: number; rmsContrast: number };
            visibility: Record<
              string,
              { scrim: number; visibleRms: number; ratio: number; threshold: number; pass: boolean }
            >;
          };
        }
      >;
    };
    for (const key of Object.keys(platesManifest.plates)) {
      const subject = full.plates[key]!.subjectZone;
      expect(subject.graded.rmsContrast).toBeGreaterThan(0);
      expect(subject.original.rmsContrast).toBeGreaterThan(0);
      for (const intensity of ['hero', 'ambient', 'dense']) {
        const visibility = subject.visibility[intensity]!;
        expect(visibility.visibleRms).toBeCloseTo(
          subject.graded.rmsContrast * (1 - visibility.scrim),
          2,
        );
        expect(visibility.pass).toBe(true);
        expect(visibility.ratio).toBeGreaterThanOrEqual(visibility.threshold);
      }
    }
  });

  it('keeps each largest served variant inside its budget', () => {
    const full = fullManifestData as unknown as {
      plates: Record<string, { largestServedBytes: number }>;
    };
    for (const [key, plate] of Object.entries(platesManifest.plates)) {
      const budget = plate.viewportClass === 'pc' ? 300 * 1024 : 150 * 1024;
      expect(full.plates[key]!.largestServedBytes).toBeLessThanOrEqual(budget);
    }
  });

  it('builds a descending-format srcset with immutable paths', () => {
    const plate = getPlate('light', '1-signin', 'pc')!;
    const srcset = srcSetFor(plate, 'avif');
    expect(srcset).toMatch(/^\/backgrounds\/light\/1-signin-pc-1280-[a-f0-9]{10}\.avif 1280w,/);
    expect(srcset).toContain('2560w');
    expect(variantsFor(plate, 'webp')).toHaveLength(3);
    expect(variantAtLeast(plate, 'jpg', 2000).width).toBe(2560);
    expect(fallbackSrc(plate)).toContain('.jpg');
  });
});

describe('selectPlate', () => {
  it('uses the sign-in hero plate before authentication', () => {
    expect(selectPlate('/sign-in', undefined, false)).toEqual({
      scene: '1-signin',
      intensity: 'hero',
      band: 'hero',
    });
  });

  it('gives importers a hero home, staff an ambient home and admin a strip', () => {
    expect(selectPlate('/', 'client_viewer', true)).toEqual({
      scene: '2-dashboard',
      intensity: 'hero',
      band: 'hero',
    });
    expect(selectPlate('/', 'agent_staff', false)).toEqual({
      scene: '2-dashboard',
      intensity: 'ambient',
      band: 'hero',
    });
    expect(selectPlate('/', 'platform_admin', false)).toEqual({
      scene: '2-dashboard',
      intensity: 'dense',
      band: 'strip',
    });
  });

  it('keeps every case tab on a corridor plate with the right band', () => {
    expect(selectPlate('/cases/abc', 'agent_staff', false)).toEqual({
      scene: '3-route',
      intensity: 'hero',
      band: 'hero',
    });
    expect(selectPlate('/cases/abc/documents', 'client_viewer', true)).toEqual({
      scene: '4-documents',
      intensity: 'hero',
      band: 'hero',
    });
    expect(selectPlate('/cases/abc/review', 'agent_staff', false)).toEqual({
      scene: '3-route',
      intensity: 'hero',
      band: 'hero',
    });
    expect(selectPlate('/cases/abc/activity', 'agent_staff', false)).toEqual({
      scene: '3-route',
      intensity: 'hero',
      band: 'hero',
    });
    expect(selectPlate('/cases/abc/payments', 'agent_staff', false)).toEqual({
      scene: '4-documents',
      intensity: 'hero',
      band: 'compact',
    });
    expect(selectPlate('/cases/abc/settings', 'agent_staff', false)).toEqual({
      scene: '4-documents',
      intensity: 'hero',
      band: 'compact',
    });
    expect(selectPlate('/check-in', 'driver', true)).toEqual({
      scene: '5-checkin',
      intensity: 'hero',
      band: 'hero',
    });
  });

  it('keeps dense back-office screens on a 176px dashboard strip', () => {
    for (const path of [
      '/cases',
      '/agents',
      '/reviews',
      '/requirements',
      '/guidance',
      '/notifications',
      '/status',
      '/rewards',
      '/demo',
    ]) {
      expect(selectPlate(path, 'platform_admin', false)).toEqual({
        scene: '2-dashboard',
        intensity: 'dense',
        band: 'strip',
      });
    }
    expect(selectPlate('/settings', 'platform_admin', false)).toEqual({
      scene: '2-dashboard',
      intensity: 'hero',
      band: 'compact',
    });
  });

  it('lets explicit empty and success states override the route', () => {
    expect(selectPlate('/cases', 'client_viewer', true, 'empty').scene).toBe('6-empty');
    expect(selectPlate('/', 'agent_staff', false, 'success').scene).toBe('7-success');
  });
});
