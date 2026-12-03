/**
 * Build the photographic background plate pipeline for Portlink.
 *
 * Sources: design/plates-src/{theme}_{scene}_{pc|mobile}.jpg
 * Originals: design/plates-src/originals/ (copies of the supplied photos)
 * Outputs: apps/web/public/backgrounds/{theme}/ fingerprinted AVIF/WebP/JPEG
 * Manifest: apps/web/src/plates/plates.manifest.json
 *
 * Usage: node scripts/build-plates.mjs [--check]
 *
 * The 14 supplied photos are AI-generated illustrations; the generation model
 * was not recorded, so the manifest says so instead of inventing a provider.
 * Theme source files are deterministic graded derivatives of those originals.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'design', 'plates-src');
const originalDir = path.join(sourceDir, 'originals');
const publicDir = path.join(root, 'apps', 'web', 'public', 'backgrounds');
const manifestPath = path.join(root, 'apps', 'web', 'src', 'plates', 'plates.manifest.json');
const runtimeManifestPath = path.join(root, 'apps', 'web', 'src', 'plates', 'plates.runtime.json');
const cropsManifestPath = path.join(root, 'apps', 'web', 'src', 'plates', 'crops.manifest.json');
const cropsRuntimeManifestPath = path.join(
  root,
  'apps',
  'web',
  'src',
  'plates',
  'crops.runtime.json',
);
const tokensPath = path.join(root, 'apps', 'web', 'src', 'styles', 'tokens.css');
const sourceMapPath = path.join(sourceDir, 'source-map.json');
const cropsPath = path.join(sourceDir, 'crops.json');
const visibilityReportPath = path.join(root, 'docs', 'plate-visibility-report.md');
const checkOnly = process.argv.includes('--check');
const cropsOnly = process.argv.includes('--crops-only');
const manifestVersion = 1;

const themes = ['light', 'dark', 'cocoa'];
const scenes = [
  '1-signin',
  '2-dashboard',
  '3-route',
  '4-documents',
  '5-checkin',
  '6-empty',
  '7-success',
];

/**
 * The source map is the reviewed pairing of pixels to scene and viewport.
 * It replaces the earlier filename-only guess recorded in ORIGINS.md.
 */
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const sourceMap = readJson(sourceMapPath);
const originals = Object.fromEntries(
  sourceMap.scenes.map((entry) => [entry.scene, { pc: entry.pc.file, mobile: entry.mobile.file }]),
);

/**
 * Explicit, measurable grades. Exposure is bounded: dark never exceeds a 25%
 * reduction before glazes, light lifts exposure by 12%, and cocoa stays close
 * to the original with a warm lift that does not erase the powder-blue sky.
 */
const grades = {
  light: {
    description: 'brighter, slightly cool/teal, lower contrast',
    exposure: 1.12,
    saturation: 0.96,
    contrast: { slope: 0.9, intercept: 0.035 },
    glazes: [
      { colour: '#d9f2f2', alpha: 0.035 },
      { colour: '#ffffff', alpha: 0.015 },
    ],
  },
  dark: {
    description: 'moody with deep blue shadows and protected highlights',
    exposure: 0.9,
    saturation: 0.94,
    contrast: { slope: 1.08, intercept: 0.004 },
    glazes: [
      { colour: '#1b3b66', alpha: 0.05 },
      { colour: '#0d1117', alpha: 0.01 },
    ],
  },
  cocoa: {
    description: 'near-original with a warm lift and preserved powder-blue sky',
    exposure: 1.01,
    saturation: 1,
    contrast: { slope: 1, intercept: 0 },
    glazes: [
      { colour: '#e2b98d', alpha: 0.04 },
      { colour: '#bcd8ef', alpha: 0.02 },
    ],
  },
};

/** Subject-zone scrim strength used by the visibility gate and Step 3 tokens. */
const subjectScrim = {
  hero: { pc: 0.16, mobile: 0.18 },
  ambient: { pc: 0.3, mobile: 0.3 },
  dense: { pc: 0.45, mobile: 0.45 },
};

const visibilityThresholds = { hero: 0.6, ambient: 0.4, dense: 0.25 };

const classes = {
  pc: {
    widths: [1280, 1920, 2560],
    largest: 2560,
    budget: 300 * 1024,
    focalPoint: [0.8, 0.65],
    zones: {
      'left-60': [0, 0, 0.6, 1],
      'top-12': [0, 0, 1, 0.12],
      'bottom-20': [0, 0.8, 1, 1],
      'right-40': [0.6, 0, 1, 1],
      subject: [0.6, 0.4, 1, 1],
    },
  },
  mobile: {
    widths: [750, 1080, 1440],
    largest: 1440,
    budget: 150 * 1024,
    focalPoint: [0.5, 0.62],
    zones: {
      'upper-55': [0, 0, 1, 0.55],
      'lower-40': [0, 0.6, 1, 1],
      'bottom-15': [0, 0.85, 1, 1],
      subject: [0, 0.6, 1, 1],
    },
  },
};

const qualities = {
  avif: [56, 48, 40, 34, 28, 24, 20],
  webp: [80, 72, 64, 58, 52, 46, 40, 34],
  jpg: [72, 64, 56, 48, 42, 36, 30],
};

const cropsConfig = existsSync(cropsPath)
  ? readJson(cropsPath)
  : { version: 1, aspects: {}, widths: [], budgetsBytes: {}, crops: [] };

function cropBudget(width) {
  const value = cropsConfig.budgetsBytes?.[String(width)];
  return typeof value === 'number' ? value : Number.MAX_SAFE_INTEGER;
}

function cropBox(focus, zoom, aspect, width, height) {
  const [aw, ah] = aspect;
  const baseW = Math.min(width, (height * aw) / ah);
  const baseH = baseW / (aw / ah);
  const cropW = clamp(baseW / Math.max(zoom, 1), 1, width);
  const cropH = clamp(baseH / Math.max(zoom, 1), 1, height);
  const left = clamp(focus[0] * width - cropW / 2, 0, width - cropW);
  const top = clamp(focus[1] * height - cropH / 2, 0, height - cropH);
  return {
    left: Math.round(left),
    top: Math.round(top),
    width: Math.round(cropW),
    height: Math.round(cropH),
  };
}

function validateCrops() {
  const errors = [];
  const sceneSet = new Set(scenes);
  const aspectNames = new Set(Object.keys(cropsConfig.aspects ?? {}));
  for (const crop of cropsConfig.crops ?? []) {
    if (!sceneSet.has(crop.scene)) errors.push(`unknown crop scene ${crop.scene}`);
    if (crop.viewportClass !== 'pc' && crop.viewportClass !== 'mobile') {
      errors.push(`invalid crop viewport ${crop.scene}/${crop.name}`);
    }
    if (!crop.name || !/^[a-z0-9-]+$/.test(crop.name)) {
      errors.push(`invalid crop name ${crop.scene}/${crop.name}`);
    }
    if (!Array.isArray(crop.focus) || crop.focus.length !== 2) {
      errors.push(`invalid focus ${crop.scene}/${crop.name}`);
    }
    if (!(crop.zoom > 0)) errors.push(`invalid zoom ${crop.scene}/${crop.name}`);
  }
  for (const required of ['16:9', '4:3', '1:1', '3:2', '21:9']) {
    if (!aspectNames.has(required)) errors.push(`missing crop aspect ${required}`);
  }
  if (!Array.isArray(cropsConfig.widths) || cropsConfig.widths.length === 0) {
    errors.push('crops.json must define widths');
  }
  if (errors.length > 0) throw new Error(`Invalid crops config:\n- ${errors.join('\n- ')}`);
}

function posix(value) {
  return value.split(path.sep).join('/');
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round(value, digits = 3) {
  return Number(value.toFixed(digits));
}

/**
 * Fail fast when the reviewed source map is incomplete, reuses an original or
 * puts a portrait image in the PC slot (or vice versa). Both plates:check and
 * plates:build call this, so CI inherits the same gate.
 */
async function validateOriginalSources() {
  const errors = [];
  const used = new Set();
  const supplied = new Set(
    readdirSync(originalDir).filter((file) => file.toLowerCase().endsWith('.jpg')),
  );

  if (sourceMap.scenes.length !== scenes.length) {
    errors.push(`expected ${scenes.length} scenes, found ${sourceMap.scenes.length}`);
  }
  for (const scene of scenes) {
    if (!sourceMap.scenes.some((entry) => entry.scene === scene)) {
      errors.push(`missing scene ${scene} in source-map.json`);
    }
  }

  for (const entry of sourceMap.scenes) {
    for (const viewportClass of ['pc', 'mobile']) {
      const file = entry[viewportClass]?.file;
      if (!file) {
        errors.push(`${entry.scene}/${viewportClass} has no source file`);
        continue;
      }
      if (used.has(file)) errors.push(`source used more than once: ${file}`);
      used.add(file);

      const fullPath = path.join(originalDir, file);
      if (!supplied.has(file) || !existsSync(fullPath)) {
        errors.push(`missing supplied original: ${file}`);
        continue;
      }

      const { width, height } = await sharp(fullPath).metadata();
      const ratio = width / height;
      const rule = sourceMap.orientationRules[viewportClass];
      if (viewportClass === 'pc' && ratio < rule.minAspectRatio) {
        errors.push(
          `${file} is ${width}x${height} (${round(ratio)}); PC needs >= ${rule.minAspectRatio}`,
        );
      }
      if (viewportClass === 'mobile' && ratio > rule.maxAspectRatio) {
        errors.push(
          `${file} is ${width}x${height} (${round(ratio)}); mobile needs <= ${rule.maxAspectRatio}`,
        );
      }
    }
  }

  for (const file of supplied) {
    if (!used.has(file)) errors.push(`supplied original not mapped: ${file}`);
  }

  if (errors.length > 0) {
    throw new Error(`Invalid plate source map:\n- ${errors.join('\n- ')}`);
  }
  return used.size;
}

function tokenColour(theme, token) {
  const css = readFileSync(tokensPath, 'utf8');
  const pattern =
    theme === 'light'
      ? /:root,\s*\[data-theme='light'\]\s*\{([\s\S]*?)\}/
      : new RegExp(`\\[data-theme='${theme}'\\]\\s*\\{([\\s\\S]*?)\\}`);
  const block = css.match(pattern)?.[1] ?? '';
  const value = block.match(new RegExp(`--${token}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
  if (!value) throw new Error(`Could not read --${token} for ${theme}`);
  return value;
}

/** A full-size SVG glaze; sharp composites overlays at natural size, so a
 *  1x1 pixel would only tint one pixel of the plate. */
async function glazedSource(file, hex, alpha) {
  const { width, height } = await sharp(file).metadata();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${hex}" fill-opacity="${alpha}"/></svg>`;
  return sharp(file).composite([{ input: Buffer.from(svg), gravity: 'northwest' }]);
}

/** Creates a calm token-colour gradient when a supplied photo is unavailable. */
async function gradientSource(theme, viewportClass) {
  const canvas = tokenColour(theme, 'bg');
  const surface = tokenColour(theme, 'surface-2');
  const size = viewportClass === 'pc' ? [1600, 900] : [900, 1600];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size[0]}" height="${size[1]}" viewBox="0 0 ${size[0]} ${size[1]}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${canvas}"/><stop offset="1" stop-color="${surface}"/>
    </linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();
}

async function ensureSource(theme, scene, viewportClass) {
  const file = path.join(sourceDir, `${theme}_${scene}_${viewportClass}.jpg`);
  const originalName = originals[scene]?.[viewportClass];
  const originalFile = originalName ? path.join(originalDir, originalName) : null;

  // Always derive from the reviewed original. Reusing an older committed
  // {theme}_{scene}_{viewport}.jpg would silently keep a stale, wrong mapping.
  if (originalFile && existsSync(originalFile)) {
    const grade = grades[theme];
    let pipeline = sharp(originalFile)
      .rotate()
      .resize({ width: 2048, withoutEnlargement: true })
      .modulate({ brightness: grade.exposure, saturation: grade.saturation })
      .linear(grade.contrast.slope, grade.contrast.intercept);
    let graded = await pipeline.jpeg({ quality: 94 }).toBuffer();
    for (const glaze of grade.glazes) {
      graded = await (
        await glazedSource(graded, glaze.colour, glaze.alpha)
      )
        .jpeg({ quality: 94 })
        .toBuffer();
    }
    await sharp(graded).jpeg({ quality: 86, mozjpeg: true }).toFile(file);
    return { file, kind: 'graded-derivative', original: originalName };
  }

  if (existsSync(file)) return { file, kind: 'committed-source' };

  await sharp(await gradientSource(theme, viewportClass)).toFile(file);
  return { file, kind: 'token-gradient-placeholder' };
}

function relativeLuminance(r, g, b) {
  const channel = (value) => {
    const scaled = value / 255;
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function percentile(sorted, fraction) {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.floor(fraction * (sorted.length - 1)));
  return sorted[index];
}

async function zoneLuminance(file, zones) {
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  const result = {};
  for (const [name, [x0, y0, x1, y1]] of Object.entries(zones)) {
    const startX = Math.floor(x0 * info.width);
    const endX = Math.ceil(x1 * info.width);
    const startY = Math.floor(y0 * info.height);
    const endY = Math.ceil(y1 * info.height);
    const stepX = Math.max(1, Math.floor((endX - startX) / 160));
    const stepY = Math.max(1, Math.floor((endY - startY) / 160));
    const values = [];
    for (let y = startY; y < endY; y += stepY) {
      for (let x = startX; x < endX; x += stepX) {
        const offset = (y * info.width + x) * info.channels;
        values.push(relativeLuminance(data[offset], data[offset + 1], data[offset + 2]));
      }
    }
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
    values.sort((a, b) => a - b);
    result[name] = {
      mean: round(mean),
      p05: round(percentile(values, 0.05)),
      p95: round(percentile(values, 0.95)),
      rmsContrast: round(Math.sqrt(variance)),
    };
  }
  return result;
}

function recommendedScrim(viewportClass) {
  return {
    hero: subjectScrim.hero[viewportClass],
    ambient: subjectScrim.ambient[viewportClass],
    dense: subjectScrim.dense[viewportClass],
  };
}

function subjectVisibility(originalZone, gradedZone, viewportClass) {
  const originalRms = originalZone?.rmsContrast ?? 0;
  const gradedRms = gradedZone.rmsContrast;
  const visibility = {};
  for (const intensity of ['hero', 'ambient', 'dense']) {
    const scrim = subjectScrim[intensity][viewportClass];
    const visibleRms = gradedRms * (1 - scrim);
    const ratio = originalRms > 0 ? visibleRms / originalRms : 0;
    const threshold = visibilityThresholds[intensity];
    visibility[intensity] = {
      scrim,
      originalRms: round(originalRms),
      gradedRms: round(gradedRms),
      visibleRms: round(visibleRms),
      ratio: round(ratio),
      threshold,
      pass: ratio >= threshold,
    };
  }
  return visibility;
}

async function encodeVariant(file, width, format, budget, crop, label) {
  const options = {
    avif: (quality) => ({ quality, effort: 3 }),
    webp: (quality) => ({ quality, effort: 4 }),
    jpg: (quality) => ({ quality, mozjpeg: true }),
  };
  const method = format === 'jpg' ? 'jpeg' : format;
  for (const quality of qualities[format]) {
    let pipeline = sharp(file);
    if (crop) pipeline = pipeline.extract(crop);
    pipeline = pipeline.resize({ width, withoutEnlargement: false });
    const buffer = await pipeline[method](options[format](quality)).toBuffer();
    if (buffer.length <= budget) return { buffer, quality, bytes: buffer.length };
  }
  let pipeline = sharp(file);
  if (crop) pipeline = pipeline.extract(crop);
  const last = await pipeline
    .resize({ width, withoutEnlargement: false })
    [method](options[format](qualities[format].at(-1)))
    .toBuffer();
  throw new Error(
    `${label ?? 'variant'} ${format} at ${width}px is ${last.length} bytes, over the ${budget}-byte budget even at minimum quality`,
  );
}

async function buildCrop(crop) {
  const originalName = originals[crop.scene]?.[crop.viewportClass];
  const originalFile = originalName ? path.join(originalDir, originalName) : null;
  if (!originalFile || !existsSync(originalFile)) {
    throw new Error(`Missing original for crop ${crop.scene}/${crop.name}/${crop.viewportClass}`);
  }
  const { width: sourceWidth, height: sourceHeight } = await sharp(originalFile).metadata();
  const aspectEntries = Object.entries(cropsConfig.aspects ?? {});
  const variants = [];
  const cropAspects =
    Array.isArray(crop.aspects) && crop.aspects.length > 0
      ? crop.aspects
      : aspectEntries.map(([name]) => name);
  const cropWidths =
    Array.isArray(crop.widths) && crop.widths.length > 0 ? crop.widths : (cropsConfig.widths ?? []);
  for (const aspectName of cropAspects) {
    const ratio = cropsConfig.aspects?.[aspectName];
    if (!ratio) throw new Error(`Unknown aspect ${aspectName} for ${crop.scene}/${crop.name}`);
    const box = cropBox(crop.focus, crop.zoom, ratio, sourceWidth, sourceHeight);
    for (const width of cropWidths) {
      const budget = cropBudget(width);
      for (const format of ['avif', 'webp', 'jpg']) {
        const encoded = await encodeVariant(
          originalFile,
          width,
          format,
          budget,
          box,
          `${crop.scene}/${crop.viewportClass}/${crop.name}/${aspectName}`,
        );
        const extension = format === 'jpg' ? 'jpg' : format;
        const hash = sha256(encoded.buffer).slice(0, 10);
        const relative = `${crop.scene}/crop-${crop.viewportClass}-${crop.name}-${aspectName.replace(':', 'x')}-${width}-${hash}.${extension}`;
        const output = path.join(publicDir, relative);
        if (!checkOnly) {
          mkdirSync(path.dirname(output), { recursive: true });
          writeFileSync(output, encoded.buffer);
        }
        variants.push({
          aspect: aspectName,
          format,
          width,
          quality: encoded.quality,
          bytes: encoded.bytes,
          path: posix(relative),
        });
      }
    }
  }
  return {
    scene: crop.scene,
    viewportClass: crop.viewportClass,
    name: crop.name,
    focus: crop.focus,
    zoom: crop.zoom,
    source: posix(path.join('design', 'plates-src', 'originals', originalName)),
    sourceSha256: sha256(readFileSync(originalFile)),
    variants,
  };
}

async function buildCrops() {
  validateCrops();
  const crops = [];
  for (const crop of cropsConfig.crops ?? []) crops.push(await buildCrop(crop));
  const totalBytes = crops.reduce(
    (sum, crop) => sum + crop.variants.reduce((inner, variant) => inner + variant.bytes, 0),
    0,
  );
  return { crops, totalBytes };
}

function runtimeCropsManifest(cropsManifest) {
  return {
    version: cropsManifest.version,
    aspects: cropsManifest.aspects,
    widths: cropsManifest.widths,
    crops: cropsManifest.crops.map((crop) => ({
      scene: crop.scene,
      viewportClass: crop.viewportClass,
      name: crop.name,
      focus: crop.focus,
      zoom: crop.zoom,
      variants: crop.variants.map(({ aspect, format, width, path }) => ({
        aspect,
        format,
        width,
        path,
      })),
    })),
  };
}

async function verifyCropsManifest(cropsManifest) {
  validateCrops();
  if (cropsManifest.version !== cropsConfig.version)
    throw new Error('Crop manifest version mismatch');
  let totalBytes = 0;
  for (const crop of cropsManifest.crops ?? []) {
    for (const variant of crop.variants ?? []) {
      const file = path.join(root, 'apps', 'web', 'public', 'backgrounds', variant.path);
      if (!existsSync(file)) throw new Error(`Missing crop variant: ${variant.path}`);
      const bytes = readFileSync(file).length;
      if (bytes !== variant.bytes) throw new Error(`Crop variant size changed: ${variant.path}`);
      const budget = cropBudget(variant.width);
      if (bytes > budget) throw new Error(`Crop budget exceeded: ${variant.path}`);
      totalBytes += bytes;
    }
  }
  if (totalBytes > 1.2 * 1024 * 1024) {
    throw new Error(`Crop total weight ${totalBytes} exceeds 1.2 MB budget`);
  }
}

async function buildPlate(theme, scene, viewportClass) {
  const config = classes[viewportClass];
  const source = await ensureSource(theme, scene, viewportClass);
  const sourceBuffer = readFileSync(source.file);
  const originalName = source.original ?? originals[scene]?.[viewportClass] ?? null;
  const originalFile = originalName ? path.join(originalDir, originalName) : null;

  const stats = await sharp(source.file).stats();
  const dominant = stats.dominant;
  const dominantColour = dominant
    ? `#${[dominant.r, dominant.g, dominant.b].map((value) => value.toString(16).padStart(2, '0')).join('')}`
    : tokenColour(theme, 'bg');

  const placeholderBuffer = await sharp(source.file)
    .resize({ width: 20 })
    .blur(1.1)
    .webp({ quality: 45 })
    .toBuffer();

  const zones = await zoneLuminance(source.file, config.zones);
  const originalZones =
    originalFile && existsSync(originalFile)
      ? await zoneLuminance(originalFile, config.zones)
      : null;
  const visibility = subjectVisibility(originalZones?.subject, zones.subject, viewportClass);
  const variants = [];
  for (const format of ['avif', 'webp', 'jpg']) {
    for (const width of config.widths) {
      const encoded = await encodeVariant(source.file, width, format, config.budget);
      const extension = format === 'jpg' ? 'jpg' : format;
      const hash = sha256(encoded.buffer).slice(0, 10);
      const filename = `${scene}-${viewportClass}-${width}-${hash}.${extension}`;
      const relative = `${theme}/${filename}`;
      const output = path.join(publicDir, relative);
      if (!checkOnly) {
        mkdirSync(path.dirname(output), { recursive: true });
        writeFileSync(output, encoded.buffer);
      }
      variants.push({
        format,
        width,
        quality: encoded.quality,
        bytes: encoded.bytes,
        path: posix(relative),
      });
    }
  }

  const largest = variants.filter((variant) => variant.width === config.largest);
  if (largest.some((variant) => variant.bytes > config.budget)) {
    throw new Error(`${theme}/${scene}/${viewportClass} exceeded its served-width budget`);
  }

  return {
    theme,
    scene,
    viewportClass,
    provenance: source.kind,
    source: posix(path.relative(root, source.file)),
    sourceSha256: sha256(sourceBuffer),
    original: originalName
      ? posix(path.join('design', 'plates-src', 'originals', originalName))
      : null,
    originalSha256:
      originalFile && existsSync(originalFile) ? sha256(readFileSync(originalFile)) : null,
    grade: source.kind === 'graded-derivative' ? grades[theme] : null,
    widths: config.widths,
    focalPoint: config.focalPoint,
    dominantColour,
    placeholder: `data:image/webp;base64,${placeholderBuffer.toString('base64')}`,
    zoneLuminance: zones,
    subjectZone: {
      original: originalZones?.subject ?? null,
      graded: zones.subject,
      visibility,
    },
    subjectScrim: recommendedScrim(viewportClass),
    variants,
    largestServedBytes: Math.max(...largest.map((variant) => variant.bytes)),
  };
}

async function verifyManifest(manifest) {
  await validateOriginalSources();
  if (manifest.version !== manifestVersion) throw new Error('Manifest version mismatch');
  if (Object.keys(manifest.plates).length !== themes.length * scenes.length * 2) {
    throw new Error('Manifest does not contain every theme, scene and viewport class');
  }
  for (const [key, plate] of Object.entries(manifest.plates)) {
    const expectedKey = `${plate.theme}_${plate.scene}_${plate.viewportClass}`;
    if (key !== expectedKey) throw new Error(`Manifest key ${key} does not match its plate`);
    const sourceFile = path.join(root, plate.source);
    if (!existsSync(sourceFile)) throw new Error(`Missing source: ${plate.source}`);
    if (sha256(readFileSync(sourceFile)) !== plate.sourceSha256) {
      throw new Error(`Source changed without rebuilding: ${plate.source}`);
    }
    if (plate.original) {
      const originalFile = path.join(root, plate.original);
      if (!existsSync(originalFile)) throw new Error(`Missing original: ${plate.original}`);
      if (sha256(readFileSync(originalFile)) !== plate.originalSha256) {
        throw new Error(`Original changed without rebuilding: ${plate.original}`);
      }
    }
    if (!plate.subjectZone?.graded || !plate.subjectZone.visibility) {
      throw new Error(`Missing subject-zone visibility metrics: ${key}`);
    }
    for (const intensity of ['hero', 'ambient', 'dense']) {
      const visibility = plate.subjectZone.visibility[intensity];
      if (!visibility || !visibility.pass) {
        throw new Error(
          `${key} ${intensity} subject visibility ${visibility?.ratio ?? 'missing'} is below ${visibility?.threshold ?? visibilityThresholds[intensity]}`,
        );
      }
    }
    if (!plate.placeholder.startsWith('data:image/webp;base64,')) {
      throw new Error(`Missing placeholder data URI: ${key}`);
    }
    for (const variant of plate.variants) {
      const file = path.join(root, 'apps', 'web', 'public', 'backgrounds', variant.path);
      if (!existsSync(file)) throw new Error(`Missing generated variant: ${variant.path}`);
      if (readFileSync(file).length !== variant.bytes) {
        throw new Error(`Generated variant size changed: ${variant.path}`);
      }
      const budget = classes[plate.viewportClass].budget;
      if (variant.width === classes[plate.viewportClass].largest && variant.bytes > budget) {
        throw new Error(`Budget exceeded: ${variant.path}`);
      }
    }
  }
}

function writeVisibilityReport(manifest) {
  const intensities = ['hero', 'ambient', 'dense'];
  const plates = Object.values(manifest.plates);
  const lines = [
    '# Plate visibility report',
    '',
    'Subject zone: PC right 40% × lower 60%; mobile lower 40%. RMS contrast is',
    'measured on linear luminance. `visible` applies the subject-zone scrim for',
    'the intended intensity. Ratios are `visible RMS / ungraded original RMS`.',
    '',
    `Thresholds: hero ≥ ${visibilityThresholds.hero}, ambient ≥ ${visibilityThresholds.ambient}, dense ≥ ${visibilityThresholds.dense}. Every plate must pass all three.`,
    '',
    '| Theme | Scene | Viewport | Original RMS | Graded RMS | Hero | Ambient | Dense |',
    '|---|---|---|---:|---:|---:|---:|---:|',
  ];
  for (const plate of plates) {
    const { original, graded, visibility } = plate.subjectZone;
    lines.push(
      `| ${plate.theme} | ${plate.scene} | ${plate.viewportClass} | ${original?.rmsContrast ?? '—'} | ${graded.rmsContrast} | ${visibility.hero.ratio} | ${visibility.ambient.ratio} | ${visibility.dense.ratio} |`,
    );
  }
  lines.push('', '## Worst case by intensity', '');
  for (const intensity of intensities) {
    const worst = plates.reduce((lowest, plate) =>
      plate.subjectZone.visibility[intensity].ratio < lowest.subjectZone.visibility[intensity].ratio
        ? plate
        : lowest,
    );
    const visibility = worst.subjectZone.visibility[intensity];
    lines.push(
      `- **${intensity}**: ${visibility.ratio} of original (${worst.theme}/${worst.scene}/${worst.viewportClass}), threshold ${visibility.threshold}.`,
    );
  }
  lines.push('');
  writeFileSync(visibilityReportPath, `${lines.join('\n')}\n`);
}

async function main() {
  if (checkOnly) {
    if (cropsOnly) {
      if (!existsSync(cropsManifestPath))
        throw new Error('Crop manifest missing; run pnpm plates:build');
      const cropsManifest = JSON.parse(readFileSync(cropsManifestPath, 'utf8'));
      await verifyCropsManifest(cropsManifest);
      console.log(`Checked ${cropsManifest.crops.length} crops.`);
      return;
    }
    if (!existsSync(manifestPath)) throw new Error('Manifest missing; run pnpm plates:build');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    await verifyManifest(manifest);
    writeVisibilityReport(manifest);
    if (existsSync(cropsManifestPath)) {
      const cropsManifest = JSON.parse(readFileSync(cropsManifestPath, 'utf8'));
      await verifyCropsManifest(cropsManifest);
      console.log(
        `Checked ${Object.keys(manifest.plates).length} plates and ${cropsManifest.crops.length} crops. Report: ${posix(path.relative(root, visibilityReportPath))}`,
      );
      return;
    }
    console.log(
      `Checked ${Object.keys(manifest.plates).length} plates; orientation, subject visibility, variants and budgets are valid. Report: ${posix(path.relative(root, visibilityReportPath))}`,
    );
    return;
  }

  if (cropsOnly) {
    await validateOriginalSources();
    const cropResult = await buildCrops();
    const cropsManifest = {
      $comment:
        'Portlink photo crops. Derived from the same AI-generated corridor originals; decorative only, never live imagery or ZRA/ASYCUDA data.',
      version: cropsConfig.version,
      generator: 'scripts/build-plates.mjs',
      aspects: cropsConfig.aspects,
      widths: cropsConfig.widths,
      budgetsBytes: cropsConfig.budgetsBytes,
      totalBytes: cropResult.totalBytes,
      crops: cropResult.crops,
    };
    writeFileSync(cropsManifestPath, `${JSON.stringify(cropsManifest, null, 2)}\n`);
    writeFileSync(
      cropsRuntimeManifestPath,
      `${JSON.stringify(runtimeCropsManifest(cropsManifest), null, 2)}\n`,
    );
    await verifyCropsManifest(cropsManifest);
    console.log(`Built ${cropResult.crops.length} crops (${cropResult.totalBytes} bytes).`);
    return;
  }

  await validateOriginalSources();
  const plates = {};
  for (const theme of themes) {
    for (const scene of scenes) {
      for (const viewportClass of ['pc', 'mobile']) {
        plates[`${theme}_${scene}_${viewportClass}`] = await buildPlate(
          theme,
          scene,
          viewportClass,
        );
      }
    }
  }

  const manifest = {
    $comment:
      'Portlink photographic plates. AI-generated illustrations of a generic Southern African freight corridor; generation model not recorded. Not real locations, live imagery, ZRA or ASYCUDA data.',
    version: manifestVersion,
    generator: 'scripts/build-plates.mjs',
    sourceMapping: sourceMap,
    provenance: {
      kind: 'ai-generated-illustration',
      model: 'not recorded with the supplied files',
      subject: 'generic Southern African freight and customs corridor',
      realLocation: false,
      liveImagery: false,
      themeVariants: 'deterministic graded derivatives of the supplied originals',
    },
    budgets: {
      pc: { largestWidth: 2560, bytes: classes.pc.budget },
      mobile: { largestWidth: 1440, bytes: classes.mobile.budget },
    },
    grades,
    visibility: {
      subjectScrim,
      thresholds: visibilityThresholds,
      subjectZones: {
        pc: classes.pc.zones.subject,
        mobile: classes.mobile.zones.subject,
      },
    },
    zones: classes,
    plates,
  };

  mkdirSync(path.dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  // Runtime-only manifest: the browser needs paths, widths and placeholders,
  // not provenance hashes or luminance statistics used by CI checks.
  const runtimePlates = Object.fromEntries(
    Object.values(plates).map((plate) => [
      `${plate.theme}_${plate.scene}_${plate.viewportClass}`,
      {
        theme: plate.theme,
        scene: plate.scene,
        viewportClass: plate.viewportClass,
        widths: plate.widths,
        focalPoint: plate.focalPoint,
        dominantColour: plate.dominantColour,
        placeholder: plate.placeholder,
        variants: plate.variants.map(({ format, width, path }) => ({ format, width, path })),
      },
    ]),
  );
  writeFileSync(
    runtimeManifestPath,
    `${JSON.stringify({ version: manifestVersion, plates: runtimePlates }, null, 2)}\n`,
  );
  await verifyManifest(manifest);
  writeVisibilityReport(manifest);

  const cropResult = await buildCrops();
  const cropsManifest = {
    $comment:
      'Portlink photo crops. Derived from the same AI-generated corridor originals; decorative only, never live imagery or ZRA/ASYCUDA data.',
    version: cropsConfig.version,
    generator: 'scripts/build-plates.mjs',
    aspects: cropsConfig.aspects,
    widths: cropsConfig.widths,
    budgetsBytes: cropsConfig.budgetsBytes,
    crops: cropResult.crops,
  };
  writeFileSync(cropsManifestPath, `${JSON.stringify(cropsManifest, null, 2)}\n`);
  writeFileSync(
    cropsRuntimeManifestPath,
    `${JSON.stringify(runtimeCropsManifest(cropsManifest), null, 2)}\n`,
  );
  await verifyCropsManifest(cropsManifest);

  const totals = Object.values(plates).map((plate) => plate.largestServedBytes);
  console.log(
    `Built ${Object.keys(plates).length} plates and ${cropResult.crops.length} crops (${cropResult.totalBytes} crop bytes). Largest plate: ${Math.max(...totals)} bytes. Manifest: ${posix(path.relative(root, manifestPath))}`,
  );
}

await main();
