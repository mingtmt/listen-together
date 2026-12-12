import type { CSSProperties } from 'react';
import { useBeat } from '@/core/hooks';

/**
 * Tempo block: Auto / Manual register, BPM readout, Tap. In auto mode the BPM
 * is live from the audio; touching the number or Tap goes to manual.
 */
export default function BpmControl({
  big = false,
  slider = false,
}: {
  big?: boolean;
  slider?: boolean;
}) {
  const beat = useBeat();
  const auto = beat.bpmSource === 'auto';
  const clamped = Math.min(200, Math.max(60, beat.bpm));

  return (
    <div className={`vn-bpmctl ${big ? 'is-big' : ''}`}>
      <div className='vn-bpmctl__row'>
        <div className='vn-seg' role='group' aria-label='Nguồn nhịp'>
          <button
            type='button'
            className={auto ? 'is-on' : ''}
            aria-pressed={auto}
            onClick={() => beat.setBpmSource('auto')}
          >
            Tự động
          </button>
          <button
            type='button'
            className={!auto ? 'is-on' : ''}
            aria-pressed={!auto}
            onClick={() => beat.setBpmSource('manual')}
          >
            Thủ công
          </button>
        </div>
        <label className='vn-bpm'>
          <span className='vn-label'>BPM</span>
          <input
            type='number'
            min={40}
            max={240}
            className={`vn-input vn-input--num ${big ? 'vn-tempo__num' : ''}`}
            value={beat.bpm}
            onChange={(e) => beat.setBpm(Number(e.target.value))}
          />
        </label>
        <button
          type='button'
          className='vn-btn vn-btn--ghost vn-btn--sm'
          onClick={beat.tapTempo}
        >
          Tap
        </button>
      </div>
      <p
        className={`vn-bpmctl__live ${auto && beat.real ? 'is-live' : ''}`}
        role='status'
      >
        <i aria-hidden />
        {auto
          ? beat.real
            ? `Đang dò nhịp từ âm thanh · ${beat.bpm} BPM`
            : 'Tự động · chờ tín hiệu âm thanh'
          : 'Thủ công · nhịp mô phỏng theo BPM bạn đặt'}
      </p>
      {slider && (
        <label className='vn-field'>
          <span className='vn-label'>
            {auto ? `Tự động (${beat.bpm})` : `Trượt để chỉnh (${beat.bpm})`}
          </span>
          <input
            type='range'
            className='vn-range'
            min={60}
            max={200}
            value={clamped}
            disabled={auto}
            style={
              { '--p': `${((clamped - 60) / 140) * 100}%` } as CSSProperties
            }
            onChange={(e) => beat.setBpm(Number(e.target.value))}
          />
        </label>
      )}
    </div>
  );
}
