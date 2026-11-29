import { describe, expect, it } from 'vitest';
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
          zoneLuminance: Record<string, { mean: number; p05: number; p95: number }>;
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
    });
  });

  it('gives importers a hero home and staff an ambient home', () => {
    expect(selectPlate('/', 'client_viewer', true)).toEqual({
      scene: '2-dashboard',
      intensity: 'hero',
    });
    expect(selectPlate('/', 'agent_staff', false)).toEqual({
      scene: '2-dashboard',
      intensity: 'ambient',
    });
    expect(selectPlate('/', 'platform_admin', false)).toEqual({
      scene: '2-dashboard',
      intensity: 'dense',
    });
  });

  it('uses route-specific scenes for case detail, documents and driver check-in', () => {
    expect(selectPlate('/cases/abc', 'agent_staff', false)).toEqual({
      scene: '3-route',
      intensity: 'hero',
    });
    expect(selectPlate('/cases/abc/documents', 'client_viewer', true)).toEqual({
      scene: '4-documents',
      intensity: 'ambient',
    });
    expect(selectPlate('/cases/abc/payments', 'agent_staff', false)).toEqual({
      scene: '2-dashboard',
      intensity: 'dense',
    });
    expect(selectPlate('/check-in', 'driver', true)).toEqual({
      scene: '5-checkin',
      intensity: 'hero',
    });
  });

  it('keeps dense back-office screens on the dashboard plate with no hero', () => {
    for (const path of [
      '/cases',
      '/agents',
      '/reviews',
      '/requirements',
      '/guidance',
      '/notifications',
      '/settings',
      '/status',
      '/demo',
    ]) {
      expect(selectPlate(path, 'platform_admin', false)).toEqual({
        scene: '2-dashboard',
        intensity: 'dense',
      });
    }
  });

  it('lets explicit empty and success states override the route', () => {
    expect(selectPlate('/cases', 'client_viewer', true, 'empty').scene).toBe('6-empty');
    expect(selectPlate('/', 'agent_staff', false, 'success').scene).toBe('7-success');
  });
});
