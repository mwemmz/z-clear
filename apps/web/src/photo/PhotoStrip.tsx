import { type ReactNode } from 'react';
import type { PhotoStoryEntry } from '../config/photoStory';
import { PhotoFigure } from './PhotoFigure';

interface Props {
  photo: PhotoStoryEntry;
  children?: ReactNode;
  className?: string;
  photoAlt?: string;
}

export function PhotoStrip({ photo, children, className, photoAlt = '' }: Props) {
  return (
    <div className={['photo-strip', className].filter(Boolean).join(' ')}>
      <div className="photo-strip__media" aria-hidden={photoAlt === '' ? true : undefined}>
        <PhotoFigure
          scene={photo.scene}
          name={photo.crop}
          aspect={photo.aspect}
          viewportClass={photo.viewportClass}
          alt={photoAlt}
          loading="lazy"
        />
      </div>
      {children ? <div className="photo-strip__content">{children}</div> : null}
    </div>
  );
}
