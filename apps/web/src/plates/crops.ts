import manifestData from './crops.runtime.json';
import type { PlateScene, ViewportClass } from './plates';

export const CROP_ASPECTS = ['16:9', '4:3', '1:1', '3:2', '21:9'] as const;
export type CropAspect = (typeof CROP_ASPECTS)[number];

export interface CropVariant {
  aspect: CropAspect;
  format: 'avif' | 'webp' | 'jpg';
  width: number;
  path: string;
}

export interface CropEntry {
  scene: PlateScene;
  viewportClass: ViewportClass;
  name: string;
  focus: [number, number];
  zoom: number;
  variants: CropVariant[];
}

interface CropsManifest {
  version: number;
  aspects: Record<CropAspect, [number, number]>;
  widths: number[];
  crops: CropEntry[];
}

export const cropsManifest = manifestData as unknown as CropsManifest;

export function getCrop(
  scene: PlateScene,
  name: string,
  aspect: CropAspect,
  width: number,
  viewportClass: ViewportClass = 'pc',
): CropVariant | undefined {
  const crop =
    cropsManifest.crops.find(
      (entry) =>
        entry.scene === scene && entry.name === name && entry.viewportClass === viewportClass,
    ) ?? cropsManifest.crops.find((entry) => entry.scene === scene && entry.name === name);
  if (!crop) return undefined;
  const availableAspect = crop.variants.some((v) => v.aspect === aspect)
    ? aspect
    : (crop.variants[0]?.aspect ?? aspect);
  const candidates = crop.variants
    .filter((variant) => variant.aspect === availableAspect)
    .sort((a, b) => a.width - b.width);
  return candidates.find((variant) => variant.width >= width) ?? candidates.at(-1);
}

export function listCrops(): CropEntry[] {
  return cropsManifest.crops;
}

export function cropSrcSet(
  scene: PlateScene,
  name: string,
  aspect: CropAspect,
  viewportClass: ViewportClass = 'pc',
): { avif: string; webp: string; jpg: string } | null {
  const crop =
    cropsManifest.crops.find(
      (entry) =>
        entry.scene === scene && entry.name === name && entry.viewportClass === viewportClass,
    ) ?? cropsManifest.crops.find((entry) => entry.scene === scene && entry.name === name);
  if (!crop) return null;
  // Fall back to any available aspect if the requested one doesn't exist
  const availableAspect = crop.variants.some((v) => v.aspect === aspect)
    ? aspect
    : (crop.variants[0]?.aspect ?? aspect);
  const byFormat = (format: CropVariant['format']) =>
    crop.variants
      .filter((variant) => variant.aspect === availableAspect && variant.format === format)
      .sort((a, b) => a.width - b.width)
      .map((variant) => `/backgrounds/${variant.path} ${variant.width}w`)
      .join(', ');
  return { avif: byFormat('avif'), webp: byFormat('webp'), jpg: byFormat('jpg') };
}
