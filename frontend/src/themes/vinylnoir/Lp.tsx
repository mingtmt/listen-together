import type { CSSProperties } from 'react';
import type { PlaylistCover } from '@/types';

/** LP sleeve: cover colour + emoji, with the record peeking out on hover. */
export default function Lp({
  cover,
  catalog,
  side,
  withDisc = true,
  className = '',
}: {
  cover?: PlaylistCover;
  catalog: string;
  side?: string;
  withDisc?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`vn-lp ${className}`}
      style={{ '--lp': cover?.color ?? '#8a8277' } as CSSProperties}
    >
      {withDisc && <span className='vn-lp__disc' aria-hidden />}
      <span className='vn-lp__sleeve'>
        <span className='vn-lp__cat'>{catalog}</span>
        <span className='vn-lp__emoji' aria-hidden>
          {cover?.emoji ?? '🎵'}
        </span>
        <span className='vn-lp__side'>{side ?? 'Stereo · 33⅓'}</span>
      </span>
    </span>
  );
}
