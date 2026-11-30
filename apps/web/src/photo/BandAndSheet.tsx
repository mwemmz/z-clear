import { type ReactNode } from 'react';
import type { PhotoStoryEntry } from '../config/photoStory';
import { PhotoFigure } from './PhotoFigure';

interface Props {
  photo: PhotoStoryEntry;
  band: ReactNode;
  children: ReactNode;
  className?: string;
  photoAlt?: string;
}

export function BandAndSheet({ photo, band, children, className, photoAlt = '' }: Props) {
  return (
    <div className={['band-sheet', className].filter(Boolean).join(' ')}>
      <div className="band-sheet__band">
        <div className="band-sheet__media" aria-hidden={photoAlt === '' ? true : undefined}>
          <PhotoFigure
            scene={photo.scene}
            name={photo.crop}
            aspect={photo.aspect}
            viewportClass={photo.viewportClass}
            alt={photoAlt}
            loading="eager"
          />
        </div>
        <div className="band-sheet__band-content">{band}</div>
      </div>
      <div className="band-sheet__sheet">{children}</div>
    </div>
  );
}
