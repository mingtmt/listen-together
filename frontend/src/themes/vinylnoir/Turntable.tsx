import { useEffect, useRef, type CSSProperties } from 'react';
import { useBeat, useSpectrum } from '@/core/hooks';

/** The vinyl itself: grooves, a label showing the sleeve art, a spindle hole. */
export function Record({
  thumb,
  spinning,
  className = '',
}: {
  thumb?: string | null;
  spinning: boolean;
  className?: string;
}) {
  return (
    <div className={`vn-rec ${spinning ? 'is-spinning' : ''} ${className}`}>
      <div className='vn-rec__label'>
        {thumb ? (
          <img src={thumb} alt='' />
        ) : (
          <span className='vn-rec__mono'>LT</span>
        )}
        <i className='vn-rec__hole' />
      </div>
    </div>
  );
}

/** One expanding ring per beat, only mounted while playing. */
function BeatRing() {
  const { beat } = useBeat();
  return <span key={beat} className='vn-tt__ring' aria-hidden />;
}

/** Real bass drives a soft vermilion halo through a CSS variable (no re-render). */
function BassHalo() {
  const ref = useRef<HTMLSpanElement>(null);
  const spectrum = useSpectrum({ bins: 8 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return spectrum.subscribe((f) => {
      el.style.setProperty(
        '--bass',
        (f.real ? f.bass : f.bass * 0.5).toFixed(3)
      );
    });
  }, [spectrum]);
  return <span ref={ref} className='vn-tt__halo' aria-hidden />;
}

interface Props {
  /** Any CSS length (platter diameter), e.g. `104px` or `min(66vw, 46vh)`. */
  size: string;
  thumb?: string | null;
  playing: boolean;
  /** Draw the tonearm (it swings onto the record while playing). */
  arm?: boolean;
  className?: string;
}

export default function Turntable({
  size,
  thumb,
  playing,
  arm = true,
  className = '',
}: Props) {
  return (
    <div
      className={`vn-tt ${playing ? 'is-playing' : ''} ${arm ? 'has-arm' : ''} ${className}`}
      style={{ '--tt': size } as CSSProperties}
      aria-hidden
    >
      <div className='vn-tt__platter'>
        {playing && <BassHalo />}
        {playing && <BeatRing />}
        <Record thumb={thumb} spinning={playing} />
        <span className='vn-tt__sheen' />
      </div>
      {arm && (
        <>
          <span className='vn-tt__plinth' />
          <span className='vn-tt__arm' />
        </>
      )}
    </div>
  );
}
