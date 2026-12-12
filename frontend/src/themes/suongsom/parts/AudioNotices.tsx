import { AlertTriangle, Volume2 } from 'lucide-react';
import { useAudioUnlock, usePlayerControls } from '@/core/hooks';
import { Btn } from './ui';

/**
 * Floating banners above the dock: the mandatory "browser blocked audio"
 * prompt and the current track error. Rendered by Layout, so they show on
 * every page including the Room.
 */
export default function AudioNotices() {
  const { audioBlocked, unlockAudio } = useAudioUnlock();
  const { trackError } = usePlayerControls();
  if (!audioBlocked && !trackError) return null;

  return (
    <div className='ss-audionotes' role='status'>
      {audioBlocked && (
        <div className='ss-audionote'>
          <Volume2 size={16} aria-hidden />
          <span>Trình duyệt đang chặn âm thanh.</span>
          <Btn variant='accent' onClick={() => void unlockAudio()}>
            Bấm để bật âm thanh
          </Btn>
        </div>
      )}
      {trackError && (
        <div className='ss-audionote ss-audionote--warn'>
          <AlertTriangle size={16} aria-hidden />
          <span>{trackError}</span>
        </div>
      )}
    </div>
  );
}
