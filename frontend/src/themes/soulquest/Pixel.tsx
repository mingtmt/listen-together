import { memo, useMemo, type CSSProperties } from 'react';
import {
  CASTLE,
  CASTLE_H,
  CASTLE_W,
  FIELD_H,
  FIELD_W,
  PALETTE,
  PETALS,
  SKY_STARS,
  SPRITES,
  buildFlowerField,
  spritePaths,
  type SpriteMap,
  type SpriteName,
} from './sprites';

const pathCache = new Map<SpriteMap, Record<string, string>>();
function pathsOf(map: SpriteMap) {
  let p = pathCache.get(map);
  if (!p) {
    p = spritePaths(map);
    pathCache.set(map, p);
  }
  return p;
}

interface SpriteProps {
  name: SpriteName;
  /** Screen pixels per sprite pixel. */
  px?: number;
  flip?: boolean;
  className?: string;
  style?: CSSProperties;
  title?: string;
}

/** Crisp pixel sprite rendered as inline SVG. Tinted by CSS `color`. */
export function Sprite({
  name,
  px = 3,
  flip,
  className = '',
  style,
  title,
}: SpriteProps) {
  const map = SPRITES[name] as SpriteMap;
  const paths = pathsOf(map);
  const w = map[0].length;
  const h = map.length;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * px}
      height={h * px}
      shapeRendering='crispEdges'
      className={`sq-sprite ${className}`}
      style={style}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable='false'
    >
      <g transform={flip ? `translate(${w} 0) scale(-1 1)` : undefined}>
        {Object.entries(paths).map(([ch, d]) => (
          <path
            key={ch}
            d={d}
            fill={PALETTE[ch] ?? 'currentColor'}
            fillOpacity={ch === '+' ? 0.5 : 1}
          />
        ))}
      </g>
    </svg>
  );
}

/** Silhouette castle skyline (two depth layers, a few lit windows). */
export const Castle = memo(function Castle({
  className = '',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${CASTLE_W} ${CASTLE_H}`}
      preserveAspectRatio='xMidYMax meet'
      shapeRendering='crispEdges'
      className={`sq-castle ${className}`}
      aria-hidden
      focusable='false'
    >
      <path d={CASTLE.far} fill='#170c3d' />
      <path d={CASTLE.near} fill='#241257' />
      <path d={CASTLE.gate} fill='#05030b' />
      <path d={CASTLE.windows} fill='#c9b6ff' className='sq-castle__lit' />
    </svg>
  );
});

/** Mound of pixel flowers for the foreground. */
export const FlowerField = memo(function FlowerField({
  className = '',
}: {
  className?: string;
}) {
  const bunches = useMemo(() => buildFlowerField(), []);
  return (
    <svg
      viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
      preserveAspectRatio='xMidYMax meet'
      shapeRendering='crispEdges'
      className={`sq-flowers ${className}`}
      aria-hidden
      focusable='false'
    >
      {bunches.map((b) => (
        <path key={b.color} d={b.d} fill={b.color} />
      ))}
    </svg>
  );
});

/** Falling pixel petals (pure CSS, hidden for reduced motion). */
export const Petals = memo(function Petals({ count = 22 }: { count?: number }) {
  return (
    <div className='sq-petals' aria-hidden>
      {PETALS.slice(0, count).map((p, i) => (
        <span
          key={i}
          className={`sq-petal sq-petal--${p.tone}`}
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              '--sq-drift': `${p.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
});

/** Twinkling night-sky pixels. */
export const Sky = memo(function Sky() {
  return (
    <div className='sq-sky' aria-hidden>
      {SKY_STARS.map((s, i) => (
        <span
          key={i}
          className='sq-sky__star'
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}
    </div>
  );
});
