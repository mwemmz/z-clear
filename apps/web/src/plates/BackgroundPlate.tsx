import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePhoneLayout } from '../app/usePhoneLayout';
import { useWorkspace } from '../app/WorkspaceContext';
import { initialTheme, THEME_CHANGE_EVENT, type Theme } from '../theme';
import {
  fallbackSrc,
  getPlate,
  PLATE_STATE_EVENT,
  preloadPlate,
  selectPlate,
  srcSetFor,
  type PlateIntensity,
  type PlateState,
  type PlateTheme,
} from './plates';

/** Map selectable UI themes to plate asset themes (warm uses light plates). */
function toPlateTheme(t: Theme): PlateTheme {
  if (t === 'warm') return 'light';
  return t as PlateTheme;
}
import {
  effectivePhotoSetting,
  isPhotoSetting,
  PHOTO_CHANGE_EVENT,
  storedPhotoSetting,
  type PhotoSetting,
} from './photo';

function dimIntensity(intensity: PlateIntensity): PlateIntensity {
  if (intensity === 'hero') return 'ambient';
  return 'dense';
}

/** Decorative background artwork is limited to the sign-in screen. */
export function BackgroundPlate() {
  const { pathname } = useLocation();
  const { user } = useWorkspace();
  const isSignInScreen = pathname.replace(/\/+$/, '') === '/sign-in' && !user;
  const phone = usePhoneLayout();
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [photoSetting, setPhotoSetting] = useState<PhotoSetting>(
    () => effectivePhotoSetting(storedPhotoSetting()).setting,
  );
  const [plateState, setPlateState] = useState<PlateState>('none');
  const [failed, setFailed] = useState(false);
  const preloaded = useRef(new Set<string>());

  useEffect(() => {
    setPlateState('none');
    setFailed(false);
  }, [pathname]);

  useEffect(() => {
    const onTheme = (event: Event) => setTheme((event as CustomEvent<Theme>).detail);
    const onPhoto = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      if (isPhotoSetting(detail)) setPhotoSetting(effectivePhotoSetting(detail).setting);
    };
    const onState = (event: Event) => {
      const detail = (event as CustomEvent<PlateState>).detail;
      setPlateState(detail === 'empty' || detail === 'success' ? detail : 'none');
    };
    window.addEventListener(THEME_CHANGE_EVENT, onTheme);
    window.addEventListener(PHOTO_CHANGE_EVENT, onPhoto);
    window.addEventListener(PLATE_STATE_EVENT, onState);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, onTheme);
      window.removeEventListener(PHOTO_CHANGE_EVENT, onPhoto);
      window.removeEventListener(PLATE_STATE_EVENT, onState);
    };
  }, []);

  useEffect(() => {
    const refresh = () => setPhotoSetting(effectivePhotoSetting(storedPhotoSetting()).setting);
    const queries = [
      '(forced-colors: active)',
      '(prefers-contrast: more)',
      '(prefers-reduced-transparency: reduce)',
    ];
    const listeners: Array<() => void> = [];
    for (const query of queries) {
      try {
        const media = window.matchMedia(query);
        const update = () => refresh();
        media.addEventListener('change', update);
        listeners.push(() => media.removeEventListener('change', update));
      } catch {
        // Older browsers keep the stored setting.
      }
    }
    const connection = (navigator as Navigator & { connection?: EventTarget }).connection;
    if (connection) {
      connection.addEventListener('change', refresh);
      listeners.push(() => connection.removeEventListener('change', refresh));
    }
    refresh();
    return () => listeners.forEach((remove) => remove());
  }, []);

  const selection = useMemo(
    () => selectPlate(pathname, user?.role, phone, plateState),
    [pathname, user?.role, phone, plateState],
  );
  const viewportClass = phone ? 'mobile' : 'pc';
  const plate = isSignInScreen
    ? getPlate(toPlateTheme(theme), selection.scene, viewportClass)
    : undefined;
  const intensity: PlateIntensity | null =
    !isSignInScreen || photoSetting === 'off'
      ? null
      : photoSetting === 'dim'
        ? dimIntensity(selection.intensity)
        : selection.intensity;
  const visible = Boolean(plate && intensity && !failed);

  const plateId = plate ? `${theme}_${selection.scene}_${viewportClass}` : '';
  useEffect(() => {
    if (!plate || !intensity || preloaded.current.has(plateId)) return;
    preloaded.current.add(plateId);
    preloadPlate(plate);
  }, [plate, intensity, plateId]);

  const [fx, fy] = plate?.focalPoint ?? [0.5, 0.5];

  useEffect(() => {
    document.documentElement.setAttribute('data-photo', photoSetting);
  }, [photoSetting]);

  useEffect(() => {
    document.documentElement.setAttribute('data-plate-intensity', intensity ?? 'off');
    return () => document.documentElement.removeAttribute('data-plate-intensity');
  }, [intensity]);

  useEffect(() => {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowMemory = nav.deviceMemory !== undefined && nav.deviceMemory <= 4;
    const lowCores =
      navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 4;
    const reducedTransparency = window.matchMedia?.(
      '(prefers-reduced-transparency: reduce)',
    ).matches;
    const allowBlur =
      isSignInScreen && photoSetting === 'full' && !lowMemory && !lowCores && !reducedTransparency;
    document.documentElement.setAttribute('data-plate-blur', allowBlur ? 'on' : 'off');
    return () => document.documentElement.removeAttribute('data-plate-blur');
  }, [isSignInScreen, photoSetting]);

  if (!isSignInScreen) return null;

  return (
    <div
      className="plate-layer"
      aria-hidden="true"
      data-intensity={intensity ?? 'off'}
      data-band={selection.band}
      data-photo={photoSetting}
      data-testid="background-plate"
    >
      <div
        className="plate-layer__placeholder"
        style={
          plate && photoSetting !== 'off'
            ? { backgroundImage: `url("${plate.placeholder}")` }
            : undefined
        }
      />
      {visible && plate ? (
        <picture className="plate-layer__picture">
          <source type="image/avif" srcSet={srcSetFor(plate, 'avif')} sizes="100vw" />
          <source type="image/webp" srcSet={srcSetFor(plate, 'webp')} sizes="100vw" />
          <img
            className="plate-layer__image"
            src={fallbackSrc(plate)}
            alt=""
            decoding="async"
            fetchPriority="high"
            style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
            onError={() => setFailed(true)}
          />
        </picture>
      ) : null}
      <div className="plate-layer__scrim" />
    </div>
  );
}
