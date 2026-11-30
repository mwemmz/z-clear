import { useMemo, useState } from 'react';
import cropsConfig from '../../../../design/plates-src/crops.json';
import sourceMap from '../../../../design/plates-src/source-map.json';
import pathsConfig from '../../../../design/plates-src/paths.json';
import manifestData from '../plates/crops.manifest.json';

type CropDef = {
  scene: string;
  viewportClass: 'pc' | 'mobile';
  name: string;
  focus: [number, number];
  zoom: number;
  aspects?: string[];
  widths?: number[];
};

const initial = cropsConfig.crops as unknown as CropDef[];

export function PlateEditor() {
  const [crops, setCrops] = useState<CropDef[]>(initial);
  const [paths] = useState(pathsConfig);
  const [selected, setSelected] = useState(0);
  const crop = crops[selected] ?? crops[0];
  const manifestCrop = useMemo(() => {
    if (!crop) return undefined;
    const m = manifestData as unknown as {
      crops: Array<{
        scene: string;
        viewportClass: string;
        name: string;
        variants: Array<{ width: number; bytes: number; aspect: string; format: string }>;
      }>;
      totalBytes?: number;
    };
    return m.crops.find(
      (entry) =>
        entry.scene === crop.scene &&
        entry.viewportClass === crop.viewportClass &&
        entry.name === crop.name,
    );
  }, [crop]);
  const original = useMemo(() => {
    if (!crop) return '';
    const scene = sourceMap.scenes.find(
      (entry: { scene: string }) => entry.scene === crop.scene,
    ) as { pc: { file: string }; mobile: { file: string } } | undefined;
    const file = crop.viewportClass === 'pc' ? scene?.pc.file : scene?.mobile.file;
    return file ? `/design/plates-src/originals/${file}` : '';
  }, [crop]);

  if (!crop) return <main style={{ padding: 24 }}>No crops configured.</main>;

  function update(patch: Partial<CropDef>) {
    setCrops((current) =>
      current.map((item, index) => (index === selected ? { ...item, ...patch } : item)),
    );
  }

  function onImageClick(event: React.MouseEvent<HTMLImageElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    update({ focus: [Number(x.toFixed(3)), Number(y.toFixed(3))] });
  }

  function download(name: 'crops.json' | 'paths.json', payload: unknown) {
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>Plate crop editor</h1>
      <p style={{ maxWidth: 760 }}>
        Dev-only. Click the photo to set the focal point, adjust zoom, then download{' '}
        <code>crops.json</code>. Use this to author the Step 1 crop library; generated assets stay
        under per-width budgets and total crop weight stays below 1.2 MB.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 24 }}>
        <div>
          <label>
            Crop
            <select
              value={selected}
              onChange={(e) => setSelected(Number(e.target.value))}
              style={{ width: '100%' }}
            >
              {crops.map((item, index) => (
                <option key={`${item.scene}-${item.viewportClass}-${item.name}`} value={index}>
                  {item.scene} {item.viewportClass} {item.name}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: 'block', marginTop: 12 }}>
            Zoom: {crop.zoom.toFixed(2)}
            <input
              type="range"
              min="1"
              max="4"
              step="0.05"
              value={crop.zoom}
              onChange={(e) => update({ zoom: Number(e.target.value) })}
              style={{ width: '100%' }}
            />
          </label>
          <p>
            Focus: {crop.focus[0].toFixed(3)}, {crop.focus[1].toFixed(3)}
          </p>
          <p style={{ fontSize: 12, color: '#444' }}>
            Variants: {manifestCrop?.variants.length ?? 0} ·{' '}
            {manifestCrop
              ? `${(manifestCrop.variants.reduce((sum, v) => sum + v.bytes, 0) / 1024).toFixed(1)} KB`
              : 'not built'}
          </p>
          <button type="button" onClick={() => download('crops.json', { ...cropsConfig, crops })}>
            Download crops.json
          </button>
          <button
            type="button"
            onClick={() => download('paths.json', paths)}
            style={{ marginLeft: 8 }}
          >
            Download paths.json
          </button>
          <p style={{ fontSize: 12, marginTop: 12 }}>
            Total crop weight:{' '}
            {(((manifestData as { totalBytes?: number }).totalBytes ?? 0) / 1024).toFixed(1)} KB /
            1228.8 KB. Paths are scaffolded for Step 5.
          </p>
        </div>
        <div>
          {original ? (
            <img
              src={original}
              alt=""
              onClick={onImageClick}
              style={{ maxWidth: '100%', cursor: 'crosshair', borderRadius: 8 }}
            />
          ) : null}
        </div>
      </div>
    </main>
  );
}
