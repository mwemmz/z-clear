import { type ReactNode } from 'react';
import { usePhoneLayout } from '../app/usePhoneLayout';
import type { PhotoStoryEntry } from '../config/photoStory';
import { PhotoFigure } from './PhotoFigure';

type StageVariant = 'tall' | 'medium' | 'strip';

interface Props {
  /** Photo crop, rendered only when showPhoto is enabled. */
  photo: PhotoStoryEntry;
  /** Photo-stage height variant. */
  stageVariant?: StageVariant;
  /** Cockpit content rendered inside the stage (title, chip, stage track, action). */
  cockpit?: ReactNode;
  /** Sheet content — the main page body on a solid surface. */
  children: ReactNode;
  /** Optional aside rendered in the sheet grid. */
  aside?: ReactNode;
  className?: string;
  photoAlt?: string;
  showPhoto?: boolean;
}

const STAGE_HEIGHT: Record<StageVariant, string> = {
  tall: 'clamp(320px, 50vh, 520px)',
  medium: 'clamp(200px, 32vh, 320px)',
  strip: '176px',
};

export function Frame({
  photo,
  stageVariant = 'tall',
  cockpit,
  children,
  aside,
  className,
  photoAlt = '',
  showPhoto = false,
}: Props) {
  const phone = usePhoneLayout();
  const preferredVc = photo.viewportClass ?? (phone ? 'mobile' : 'pc');
  const vc = preferredVc;
  return (
    <div
      className={['frame', showPhoto ? 'frame--photo' : 'frame--plain', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className="frame__stage"
        style={showPhoto ? { minHeight: STAGE_HEIGHT[stageVariant] } : undefined}
      >
        {showPhoto ? (
          <div className="frame__photo" aria-hidden={photoAlt === '' ? true : undefined}>
            <PhotoFigure
              scene={photo.scene}
              name={photo.crop}
              aspect={photo.aspect}
              viewportClass={vc}
              alt={photoAlt}
              loading="eager"
            />
          </div>
        ) : null}
        {cockpit ? <div className="frame__cockpit">{cockpit}</div> : null}
      </div>
      <div className={`frame__sheet${aside ? ' frame__sheet--with-aside' : ''}`}>
        <div className="frame__main">{children}</div>
        {aside ? <aside className="frame__aside">{aside}</aside> : null}
      </div>
    </div>
  );
}
