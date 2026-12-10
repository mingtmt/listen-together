import { useEffect, useRef } from 'react';
import { subscribeFrame } from '@/core/hooks/useBeat';
import dawn from '../assets/wall-dawn.webp';
import day from '../assets/wall-day.webp';
import dayPortrait from '../assets/wall-day-portrait.webp';
import night from '../assets/wall-night.webp';

export type WallpaperVariant = 'day' | 'night' | 'dawn';

const SOURCES: Record<WallpaperVariant, { wide: string; tall?: string }> = {
  day: { wide: day, tall: dayPortrait },
  night: { wide: night },
  dawn: { wide: dawn },
};

/**
 * Full-bleed illustrated wallpaper with drifting mist bands. The sun / moon
 * halo breathes with the (simulated) beat through a CSS variable, so nothing
 * re-renders per frame.
 */
export default function Wallpaper({ variant }: { variant: WallpaperVariant }) {
  const ref = useRef<HTMLDivElement>(null);
  const src = SOURCES[variant];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let smooth = 0;
    return subscribeFrame((s) => {
      const target = s.playing ? s.energy : 0;
      smooth += (target - smooth) * 0.12;
      el.style.setProperty('--ss-pulse', smooth.toFixed(3));
    });
  }, []);

  return (
    <div ref={ref} className={`ss-wall ss-wall--${variant}`} aria-hidden>
      <picture>
        {src.tall && (
          <source media='(max-aspect-ratio: 4/5)' srcSet={src.tall} />
        )}
        <img src={src.wide} alt='' className='ss-wall__img' />
      </picture>
      <span className='ss-wall__halo' />
      <span className='ss-wall__mist ss-wall__mist--a' />
      <span className='ss-wall__mist ss-wall__mist--b' />
      <span className='ss-wall__shade' />
    </div>
  );
}
