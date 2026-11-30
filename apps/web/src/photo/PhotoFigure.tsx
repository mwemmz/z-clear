import { type ImgHTMLAttributes } from 'react';
import { cropSrcSet, type CropAspect } from '../plates/crops';
import type { PlateScene, ViewportClass } from '../plates/plates';

interface Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> {
  scene: PlateScene;
  name: string;
  aspect: CropAspect;
  viewportClass?: ViewportClass;
  /** Decorative by default; provide alt for meaningful content. */
  alt?: string;
  className?: string;
}

export function PhotoFigure({
  scene,
  name,
  aspect,
  viewportClass = 'pc',
  alt = '',
  className,
  loading = 'lazy',
  decoding = 'async',
  ...imgProps
}: Props) {
  const sets = cropSrcSet(scene, name, aspect, viewportClass);
  const pictureClass = ['photo-figure', className].filter(Boolean).join(' ');
  if (!sets) return null;
  const fallback = sets.jpg.split(', ').at(-1)?.split(' ')[0] ?? '';
  return (
    <picture className={pictureClass} data-aspect={aspect}>
      {sets.avif ? <source type="image/avif" srcSet={sets.avif} sizes="100vw" /> : null}
      {sets.webp ? <source type="image/webp" srcSet={sets.webp} sizes="100vw" /> : null}
      <img
        src={fallback}
        srcSet={sets.jpg}
        sizes="100vw"
        alt={alt}
        loading={loading}
        decoding={decoding}
        {...imgProps}
      />
    </picture>
  );
}
