import { useMemo } from 'react';

interface RoutePoint {
  x: number;
  y: number;
  label?: string;
}

interface Props {
  route: RoutePoint[];
  className?: string;
  /** Current progress 0-1 along the route. */
  progress?: number;
}

export function RouteIllustration({ route, className, progress = 0 }: Props) {
  const pathD = useMemo(() => {
    if (route.length === 0) return '';
    return route.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  }, [route]);

  const totalLength = useMemo(() => {
    let len = 0;
    for (let i = 1; i < route.length; i++) {
      const prev = route[i - 1];
      const curr = route[i];
      if (!prev || !curr) continue;
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      len += Math.sqrt(dx * dx + dy * dy);
    }
    return len;
  }, [route]);

  const progressLength = totalLength * Math.max(0, Math.min(1, progress));

  return (
    <svg
      className={['route-illustration', className].filter(Boolean).join(' ')}
      viewBox="0 0 400 200"
      role="img"
      aria-label="Illustrative freight route"
    >
      <path
        d={pathD}
        fill="none"
        stroke="var(--border-strong, #c9b99a)"
        strokeWidth="2"
        strokeDasharray="6 4"
      />
      {progressLength > 0 ? (
        <path
          d={pathD}
          fill="none"
          stroke="var(--accent, #2f6a94)"
          strokeWidth="3"
          strokeDasharray={`${progressLength} ${totalLength}`}
          strokeLinecap="round"
        />
      ) : null}
      {route.map((point, i) => (
        <g key={i}>
          <circle
            cx={point.x}
            cy={point.y}
            r="4"
            fill={
              i === 0 || i === route.length - 1 ? 'var(--accent, #2f6a94)' : 'var(--surface, #fff)'
            }
            stroke="var(--accent, #2f6a94)"
            strokeWidth="2"
          />
          {point.label ? (
            <text
              x={point.x}
              y={point.y - 8}
              textAnchor="middle"
              fontSize="10"
              fill="var(--text, #1f1610)"
            >
              {point.label}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
