import type { ReactNode } from 'react';
import { cropForRole, type PhotoStoryEntry } from '../config/photoStory';
import { Frame } from '../photo/Frame';
import { StatusPill, type StatusTone } from '../ui';
import {
  IsometricDeliveryTruck,
  IsometricDocsFolder,
  IsometricParcel,
  VehicleThumb,
} from './LogisticsVisuals';

export type VisualArtKind = 'parcel' | 'truck' | 'docs' | 'fleet';

interface BadgeSpec {
  label: string;
  tone?: StatusTone;
}

interface Props {
  eyebrow: string;
  title: string;
  description: string;
  art?: VisualArtKind;
  photo?: PhotoStoryEntry;
  badges?: BadgeSpec[];
  actions?: ReactNode;
  children: ReactNode;
}

function renderArt(art: VisualArtKind) {
  if (art === 'truck') return <IsometricDeliveryTruck className="visual-stage-banner__art" />;
  if (art === 'docs') return <IsometricDocsFolder className="visual-stage-banner__art" />;
  if (art === 'fleet') return <VehicleThumb kind="semi" className="visual-stage-banner__art" />;
  return <IsometricParcel className="visual-stage-banner__art" />;
}

/**
 * Shared visual-first Frame wrapper for secondary pages so every route
 * shares SignInPage's stage-and-sheet architecture and bespoke 3D/fleet art.
 */
export function VisualPageFrame({
  eyebrow,
  title,
  description,
  art = 'parcel',
  photo,
  badges,
  actions,
  children,
}: Props) {
  const cockpit = (
    <div className="visual-stage-banner">
      <div className="visual-stage-banner__copy">
        <span className="eyebrow">{eyebrow}</span>
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}
        >
          <h1 style={{ margin: 0 }}>{title}</h1>
          {badges?.map((badge) => (
            <StatusPill key={badge.label} tone={badge.tone ?? 'info'}>
              {badge.label}
            </StatusPill>
          ))}
        </div>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
          {description}
        </p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        {actions}
        {renderArt(art)}
      </div>
    </div>
  );

  return (
    <Frame
      photo={photo ?? cropForRole('agent')}
      stageVariant="strip"
      className="page-frame page-frame--compact"
      cockpit={cockpit}
    >
      {children}
    </Frame>
  );
}
