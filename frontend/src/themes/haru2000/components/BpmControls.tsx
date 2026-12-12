import { useBeat } from '@/core/hooks';
import { cx } from '../lib';

/** "Tự động / Thủ công" tempo switch + live detected-BPM chip. */
export default function BpmSource({ className }: { className?: string }) {
  const beat = useBeat();
  const auto = beat.bpmSource === 'auto';

  return (
    <div className={cx('h-bpmsrc', className)}>
      <div className='h-modes h-modes--sm' role='group' aria-label='Nguồn nhịp'>
        <button
          type='button'
          className='h-mode'
          aria-pressed={auto}
          onClick={() => beat.setBpmSource('auto')}
          title='Tự dò nhịp từ bài đang phát'
        >
          Tự động
        </button>
        <button
          type='button'
          className='h-mode'
          aria-pressed={!auto}
          onClick={() => beat.setBpmSource('manual')}
          title='Tự đặt BPM hoặc gõ nhịp'
        >
          Thủ công
        </button>
      </div>
      {auto && (
        <span
          className='h-led-chip h-bpmsrc-live'
          data-on={beat.real}
          role='status'
        >
          {beat.real ? `Đang dò: ${beat.bpm} BPM` : 'Chờ âm thanh...'}
        </span>
      )}
    </div>
  );
}
