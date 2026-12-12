import { useBeat } from '@/core/hooks';
import { Field } from './ui';
import { btnGhostSm, input } from './cls';

const SOURCES = [
  { id: 'auto', label: 'AUTO' },
  { id: 'manual', label: 'MANUAL' },
] as const;

/**
 * BPM readout + AUTO/MANUAL switch + TAP. In AUTO the number is the tempo
 * detected from the audio, updating live; typing or tapping switches to MANUAL.
 */
export function BpmControl({ className = '' }: { className?: string }) {
  const beat = useBeat();
  const auto = beat.bpmSource === 'auto';

  return (
    <div className={`sq-bpm ${className}`}>
      <div className='sq-seg sq-seg--sm' role='group' aria-label='Nguồn nhịp'>
        {SOURCES.map((s) => (
          <button
            key={s.id}
            type='button'
            className='sq-seg__btn'
            aria-pressed={beat.bpmSource === s.id}
            onClick={() => beat.setBpmSource(s.id)}
          >
            <span className='sq-seg__en'>{s.label}</span>
          </button>
        ))}
      </div>
      <Field label='BPM' className='sq-field--bpm'>
        <input
          type='number'
          min={40}
          max={240}
          className={`${input} sq-input--bpm`}
          value={beat.bpm}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v) && v > 0) beat.setBpm(v);
          }}
        />
      </Field>
      <button type='button' className={btnGhostSm} onClick={beat.tapTempo}>
        TAP
      </button>
      <p className='sq-bpm__state' aria-live='polite'>
        {auto
          ? beat.real
            ? '* Đang dò nhịp từ âm thanh'
            : '* Chưa có tín hiệu, tạm tính nhịp'
          : '* Nhịp do bạn đặt'}
      </p>
    </div>
  );
}
