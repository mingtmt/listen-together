import { Volume2 } from 'lucide-react';
import { useAudioUnlock } from '@/core/hooks';
import { btn } from './styles';

/** Shown when the browser blocks audio (e.g. joining a room that is already playing). */
export default function AudioUnlockPrompt() {
  const { audioBlocked, unlockAudio } = useAudioUnlock();
  if (!audioBlocked) return null;

  return (
    <div className='flex items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3'>
      <p className='text-sm text-amber-900'>
        Trình duyệt đang chặn âm thanh. Bấm để nghe cùng phòng.
      </p>
      <button className={btn} onClick={() => void unlockAudio()}>
        <Volume2 size={16} /> Bấm để bật âm thanh
      </button>
    </div>
  );
}
