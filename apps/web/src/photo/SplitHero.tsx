import { type ReactNode } from 'react';
import type { PhotoStoryEntry } from '../config/photoStory';
import { PhotoFigure } from './PhotoFigure';

interface Props {
  photo: PhotoStoryEntry;
  children: ReactNode;
  className?: string;
  /** Keep photo decorative. */
  photoAlt?: string;
}

export function SplitHero({ photo, children, className, photoAlt = '' }: Props) {
  return (
    <section className={['split-hero', className].filter(Boolean).join(' ')}>
      <div className="split-hero__media" aria-hidden={photoAlt === '' ? true : undefined}>
        <PhotoFigure
          scene={photo.scene}
          name={photo.crop}
          aspect={photo.aspect}
          viewportClass={photo.viewportClass}
          alt={photoAlt}
          loading="eager"
          fetchPriority="high"
        />
      </div>
      <div className="split-hero__panel">{children}</div>
    </section>
  );
}
