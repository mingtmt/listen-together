import { useAudioUnlock } from '@/core/hooks';
import { Dialogue } from './Dialogue';
import { btn } from './cls';

/**
 * Browser autoplay block, in-universe: an invisible seal mutes the music until
 * the player clicks. Renders nothing while audio is allowed.
 */
export function AudioUnlock({ className = '' }: { className?: string }) {
  const { audioBlocked, unlockAudio } = useAudioUnlock();
  if (!audioBlocked) return null;
  return (
    <div className={`sq-unlock ${className}`} role='status'>
      <Dialogue
        tone='bad'
        text='Một sức mạnh vô hình chặn âm thanh. Bấm để giải phong ấn.'
      >
        <div className='sq-unlock__act'>
          <button
            type='button'
            className={btn}
            onClick={() => void unlockAudio()}
          >
            Giải phong ấn
          </button>
        </div>
      </Dialogue>
    </div>
  );
}
