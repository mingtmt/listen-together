import { ArrowDown } from 'lucide-react';
import { useAudioUnlock, usePlayerControls } from '@/core/hooks';
import { Erratum } from './ui';

/**
 * Autoplay is blocked: an invitation to "drop the needle". `float` is the
 * global toast used by Layout, `inline` sits in the Room page.
 */
export function NeedleNotice({
  variant = 'float',
}: {
  variant?: 'float' | 'inline';
}) {
  const { audioBlocked, unlockAudio } = useAudioUnlock();
  if (!audioBlocked) return null;
  return (
    <div
      className={`vn-needle vn-paper ${variant === 'float' ? 'is-float' : 'is-inline'}`}
      role='status'
    >
      <button
        type='button'
        className='vn-needle__btn'
        onClick={() => void unlockAudio()}
      >
        <span className='vn-needle__lamp' aria-hidden />
        <span className='vn-needle__text'>
          <span className='vn-needle__kicker'>
            Trình duyệt đang giữ im lặng
          </span>
          <span className='vn-needle__title'>
            Chạm để <em>thả kim</em>
            <span> &mdash; bật âm thanh</span>
          </span>
        </span>
        <ArrowDown
          size={18}
          strokeWidth={1.5}
          aria-hidden
          className='vn-needle__arrow'
        />
      </button>
    </div>
  );
}

/** The current track failed to load: an erratum note (auto-skips shortly after). */
export function TrackErratum({ className = '' }: { className?: string }) {
  const { trackError } = usePlayerControls();
  if (!trackError) return null;
  return (
    <div className={className}>
      <Erratum>{trackError}</Erratum>
    </div>
  );
}
