import type { CSSProperties, ReactNode } from 'react';
import { useBeat, usePlayerControls } from '@/core/hooks';
import { Castle, FlowerField, Petals, Sky, Sprite } from './Pixel';

/**
 * The glowing hero heart. Re-renders once per beat and restarts a stepped
 * pulse animation, so it thumps in time with the (simulated) beat while a
 * song plays and just floats when idle.
 */
export function HeroHeart({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const { beat, energy, bpm } = useBeat();
  const { isPlaying } = usePlayerControls();
  const px = size === 'lg' ? 10 : size === 'md' ? 8 : 4;
  return (
    <div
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
  className?: string;
  children?: ReactNode;
}

/**
 * The hero "game scene": night sky, light cone, silhouette castle, flower
 * field, falling petals and the pulsing heart. `children` render over the
 * scene (HUD overlays).
 */
export function Stage({ size = 'full', className = '', children }: StageProps) {
  return (
    <div className={`sq-stage sq-stage--${size} ${className}`}>
      <Sky />
      <div className='sq-stage__cone' aria-hidden />
      <div className='sq-stage__cone sq-stage__cone--b' aria-hidden />
      <div className='sq-stage__heart'>
        <HeroHeart size={size === 'compact' ? 'sm' : size === 'fill' ? 'lg' : 'md'} />
      </div>
      <Sprite name='sparkle' px={4} className='sq-stage__sparkle sq-stage__sparkle--a' />
      <Sprite name='sparkle' px={3} className='sq-stage__sparkle sq-stage__sparkle--b' />
      <Castle className='sq-stage__castle' />
      <FlowerField className='sq-stage__flowers' />
      <Petals count={size === 'compact' ? 10 : 22} />
      {children && <div className='sq-stage__overlay'>{children}</div>}
    </div>
  );
}
