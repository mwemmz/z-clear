import { type ReactNode } from 'react';
import type { PhotoStoryEntry } from '../config/photoStory';
import { PhotoFigure } from './PhotoFigure';

interface Props {
  photo: PhotoStoryEntry;
  strip: ReactNode;
  children: ReactNode;
  className?: string;
  photoAlt?: string;
}

export function StripAndSolid({ photo, strip, children, className, photoAlt = '' }: Props) {
  return (
    <div className={['strip-solid', className].filter(Boolean).join(' ')}>
      <div className="strip-solid__strip" aria-hidden={photoAlt === '' ? true : undefined}>
        <PhotoFigure
          scene={photo.scene}
          name={photo.crop}
          aspect={photo.aspect}
          viewportClass={photo.viewportClass}
          alt={photoAlt}
          loading="lazy"
        />
        <div className="strip-solid__strip-content">{strip}</div>
      </div>
      <div className="strip-solid__body">{children}</div>
    </div>
  );
}
