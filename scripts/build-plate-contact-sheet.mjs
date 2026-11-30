/**
 * Build a labelled contact sheet of every generated plate for human review.
 *
 * Usage: node scripts/build-plate-contact-sheet.mjs
 * Output: docs/plate-contact-sheet.jpg
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(
  readFileSync(path.join(root, 'apps', 'web', 'src', 'plates', 'plates.manifest.json'), 'utf8'),
);
const output = path.join(root, 'docs', 'plate-contact-sheet.jpg');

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
const rows = themes.flatMap((theme) => [`${theme}-pc`, `${theme}-mobile`]);
const cellWidth = 240;
const cellHeight = 184;
const imageHeight = 150;
const gap = 8;
const margin = 16;
const width = margin * 2 + scenes.length * cellWidth + (scenes.length - 1) * gap;
const height = margin * 2 + rows.length * cellHeight + (rows.length - 1) * gap;

function escapeXml(value) {
  return String(value).replace(/[<>&"']/g, (character) => {
    const entities = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' };
    return entities[character];
  });
}

async function cell(theme, scene, viewportClass) {
  const plate = manifest.plates[`${theme}_${scene}_${viewportClass}`];
  if (!plate) throw new Error(`Missing plate ${theme}/${scene}/${viewportClass}`);
  const variant =
    plate.variants.find(
      (entry) => entry.format === 'webp' && entry.width === (viewportClass === 'pc' ? 1280 : 750),
    ) ?? plate.variants.find((entry) => entry.format === 'webp');
  if (!variant) throw new Error(`Missing WebP variant for ${theme}/${scene}/${viewportClass}`);

  const file = path.join(root, 'apps', 'web', 'public', 'backgrounds', variant.path);
  const thumbnail = await sharp(file)
    .resize(cellWidth, imageHeight, { fit: 'cover', position: sharp.strategy.attention })
    .jpeg({ quality: 86 })
    .toBuffer();
  const label =
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cellWidth}" height="${cellHeight - imageHeight}">
    <rect width="100%" height="100%" fill="#111827"/>
    <text x="10" y="21" fill="#f9fafb" font-family="sans-serif" font-size="12">${escapeXml(theme)} · ${escapeXml(scene)} · ${viewportClass.toUpperCase()}</text>
  </svg>`);

  return sharp({
    create: { width: cellWidth, height: cellHeight, channels: 3, background: '#111827' },
  })
    .composite([
      { input: thumbnail, top: 0, left: 0 },
      { input: label, top: imageHeight, left: 0 },
    ])
    .jpeg({ quality: 88 })
    .toBuffer();
}

const composites = [];
for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
  const [theme, viewportClass] = rows[rowIndex].split('-');
  for (let columnIndex = 0; columnIndex < scenes.length; columnIndex += 1) {
    composites.push({
      input: await cell(theme, scenes[columnIndex], viewportClass),
      top: margin + rowIndex * (cellHeight + gap),
      left: margin + columnIndex * (cellWidth + gap),
    });
  }
}

mkdirSync(path.dirname(output), { recursive: true });
const sheet = await sharp({
  create: { width, height, channels: 3, background: '#0b1220' },
})
  .composite(composites)
  .jpeg({ quality: 88, mozjpeg: true })
  .toBuffer();
writeFileSync(output, sheet);
console.log(
  `Wrote ${composites.length} labelled plates to ${path.relative(root, output)} (${sheet.length} bytes).`,
);
