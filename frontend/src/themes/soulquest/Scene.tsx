import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useBeat, usePlayerControls, useSpectrum } from '@/core/hooks';
import { Castle, FlowerField, Petals, Sky, Sprite } from './Pixel';
import { Spectrum } from './Spectrum';

/**
 * The glowing hero heart. Re-renders once per beat and restarts a stepped
 * pulse animation, so it thumps in time with the (simulated) beat while a
 * song plays and just floats when idle.
 */
export function HeroHeart({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const { beat, energy, bpm } = useBeat();
  const { isPlaying } = usePlayerControls();
  const px = size === 'lg' ? 10 : size === 'md' ? 8 : 4;
  const ref = useRef<HTMLDivElement>(null);
  const spectrum = useSpectrum({ bins: 8 });

  // Real bass -> CSS variable (stepped to 0.1 so it reads as pixel-y glow and
  // only touches the DOM when the value really changes).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = -1;
    const set = (v: number) => {
      if (v === last) return;
      last = v;
      el.style.setProperty('--sq-bass', String(v));
    };
    const unsub = spectrum.subscribe((f) => set(Math.round(f.bass * 10) / 10));
    return () => {
      unsub();
      set(0);
    };
  }, [spectrum]);

  return (
    <div
      ref={ref}
      className={`sq-hero-heart sq-hero-heart--${size}`}
      data-playing={isPlaying}
      style={
        {
          '--sq-beat': `${Math.round(60000 / Math.max(40, bpm))}ms`,
          '--sq-energy': isPlaying ? energy : 0.4,
        } as CSSProperties
      }
    >
      <div key={isPlaying ? beat : 'idle'} className='sq-hero-heart__pulse'>
        <Sprite name='heartBig' px={px} className='sq-heart-color' />
      </div>
    </div>
  );
}

interface StageProps {
  size?: 'compact' | 'full' | 'fill';
  /** Pixel spectrum rising behind the castle. */
  spectrum?: boolean;
  className?: string;
  children?: ReactNode;
}

/**
 * The hero "game scene": night sky, light cone, silhouette castle, flower
 * field, falling petals and the pulsing heart. `children` render over the
 * scene (HUD overlays).
 */
export function Stage({
  size = 'full',
  spectrum = false,
  className = '',
  children,
}: StageProps) {
  return (
    <div className={`sq-stage sq-stage--${size} ${className}`}>
      <Sky />
      <div className='sq-stage__cone' aria-hidden />
      <div className='sq-stage__cone sq-stage__cone--b' aria-hidden />
      {spectrum && (
        <Spectrum
          bins={48}
          cell={6}
          barCells={3}
          className='sq-stage__spectrum'
          label='Phổ âm thanh'
        />
      )}
      <div className='sq-stage__heart'>
        <HeroHeart
          size={size === 'compact' ? 'sm' : size === 'fill' ? 'lg' : 'md'}
        />
      </div>
      <Sprite
        name='sparkle'
        px={4}
        className='sq-stage__sparkle sq-stage__sparkle--a'
      />
      <Sprite
        name='sparkle'
        px={3}
        className='sq-stage__sparkle sq-stage__sparkle--b'
      />
      <Castle className='sq-stage__castle' />
      <FlowerField className='sq-stage__flowers' />
      <Petals count={size === 'compact' ? 10 : 22} />
      {children && <div className='sq-stage__overlay'>{children}</div>}
    </div>
  );
}
