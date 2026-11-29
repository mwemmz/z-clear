import { Image, ImageBroken, SlidersHorizontal } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import {
  applyPhotoSetting,
  effectivePhotoSetting,
  isPhotoSetting,
  PHOTO_CHANGE_EVENT,
  storedPhotoSetting,
  type PhotoSetting,
} from '../plates/photo';

const OPTIONS: Array<{ value: PhotoSetting; label: string; icon: typeof Image }> = [
  { value: 'full', label: 'Full', icon: Image },
  { value: 'dim', label: 'Dim', icon: SlidersHorizontal },
  { value: 'off', label: 'Off', icon: ImageBroken },
];

const REASON_LABELS: Record<string, string> = {
  'forced-colors': 'Your system forced-colours mode turns photos off.',
  'prefers-contrast': 'Your system requests higher contrast, so photos are off.',
  'save-data': 'Save-Data is on, so photos are off to protect your data.',
  'prefers-reduced-transparency': 'Reduced transparency switches photos to Dim.',
};

/** Photo-background preference. Automatic overrides are explained, not hidden. */
export function PhotoSettingSwitcher() {
  const [stored, setStored] = useState<PhotoSetting>(storedPhotoSetting);
  const [reason, setReason] = useState<string | null>(null);

  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      if (isPhotoSetting(detail)) setStored(detail);
    };
    const refresh = () => setReason(effectivePhotoSetting(stored).reason);
    refresh();
    window.addEventListener(PHOTO_CHANGE_EVENT, sync);
    return () => window.removeEventListener(PHOTO_CHANGE_EVENT, sync);
  }, [stored]);

  return (
    <div className="photo-setting">
      <div className="theme-switcher" role="group" aria-label="Photo backgrounds">
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            className="theme-switcher__option"
            aria-pressed={stored === value}
            onClick={() => {
              setStored(value);
              applyPhotoSetting(value);
            }}
          >
            <Icon size={20} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <p className="recent-cases__meta">
        Decorative corridor illustrations, saved on this phone. No live cameras or locations.
      </p>
      {reason ? <p className="hint">{REASON_LABELS[reason] ?? reason}</p> : null}
    </div>
  );
}
