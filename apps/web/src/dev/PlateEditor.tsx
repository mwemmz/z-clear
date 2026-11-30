import { useMemo, useState } from 'react';
import cropsConfig from '../../../../design/plates-src/crops.json';
import sourceMap from '../../../../design/plates-src/source-map.json';
import pathsConfig from '../../../../design/plates-src/paths.json';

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
  const [paths, setPaths] = useState(pathsConfig);
  const [selected, setSelected] = useState(0);
  const crop = crops[selected] ?? crops[0];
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
      <p>Dev-only. Click the photo to set focal point, adjust zoom, then download crops.json.</p>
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
            Paths are scaffolded for Step 5; edit <code>paths.json</code> after downloading if
            needed.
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
