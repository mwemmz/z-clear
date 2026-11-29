import type { HTMLAttributes, ReactNode } from 'react';

export type GlassPanelVariant = 'glass' | 'solid' | 'scrim-chip';

interface Props extends HTMLAttributes<HTMLDivElement> {
  variant?: GlassPanelVariant;
  children: ReactNode;
}

/**
 * Surface layer above the photographic plate. Text always sits on one of
 * these; nothing is baked into an image. `glass` is at least 90% opaque,
 * `solid` is used for tables, forms, payment capture and review comparisons,
 * and `scrim-chip` is for labels and status pills over a plate.
 */
export function GlassPanel({ variant = 'glass', className = '', children, ...rest }: Props) {
  return (
    <div className={`glass-panel glass-panel--${variant} ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
