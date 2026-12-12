import type { CSSProperties } from 'react';
import { RotateCcw, SlidersVertical } from 'lucide-react';
import { useEqualizer } from '@/core/hooks';
import { Btn } from './ui';
import { cx } from './cx';

const fmtDb = (db: number) => `${db > 0 ? '+' : ''}${db.toFixed(1)}`;

/**
 * 10-band equalizer in the GNOME "sound settings" style: on/off switch,
 * preset select, preamp and vertical band sliders. Used in Settings and as
 * the Room page popover.
 */
export default function EqPanel({ compact = false }: { compact?: boolean }) {
  const eq = useEqualizer();

  return (
    <section
      className={cx('ss-eqpanel', compact && 'ss-eqpanel--compact')}
      aria-label='Equalizer'
    >
      <div className='ss-eqpanel__head'>
        <p className='ss-eqpanel__title'>
          <SlidersVertical size={15} aria-hidden /> Equalizer
        </p>
        <button
          type='button'
          className={cx('ss-eqpanel__toggle', eq.enabled && 'is-on')}
          role='switch'
          aria-checked={eq.enabled}
          aria-label='Bật equalizer'
          onClick={() => eq.setEnabled(!eq.enabled)}
        >
          <span className='ss-switch' aria-hidden />
        </button>
      </div>

      <div className='ss-eqpanel__bar'>
        <select
          className='ss-select'
          aria-label='Preset'
          value={eq.presetId}
          disabled={!eq.enabled}
          onChange={(e) => eq.applyPreset(e.target.value)}
        >
          {eq.presetId === eq.customPresetId && (
            <option value={eq.customPresetId}>Tuỳ chỉnh</option>
          )}
          {eq.presets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <Btn variant='ghost' onClick={eq.reset} disabled={!eq.enabled}>
          <RotateCcw size={14} /> Đặt lại
        </Btn>
      </div>

      <div className={cx('ss-eqpanel__body', !eq.enabled && 'is-off')}>
        <label className='ss-eqpanel__preamp'>
          <span>Preamp</span>
          <input
            type='range'
            className='ss-slider'
            min={eq.minDb}
            max={eq.maxDb}
            step={0.5}
            value={eq.preamp}
            style={
              {
                '--ss-fill': `${((eq.preamp - eq.minDb) / (eq.maxDb - eq.minDb)) * 100}%`,
              } as CSSProperties
            }
            disabled={!eq.enabled}
            onChange={(e) => eq.setPreamp(Number(e.target.value))}
          />
          <span className='ss-mono'>{fmtDb(eq.preamp)} dB</span>
        </label>

        <div className='ss-eqpanel__bands'>
          {eq.bands.map((b, i) => (
            <div key={b.freq} className='ss-eqband'>
              <span className='ss-eqband__val ss-mono'>{fmtDb(b.gain)}</span>
              <input
                type='range'
                className='ss-eqband__range'
                aria-label={`${b.label} Hz`}
                min={eq.minDb}
                max={eq.maxDb}
                step={0.5}
                value={b.gain}
                disabled={!eq.enabled}
                onChange={(e) => eq.setBandGain(i, Number(e.target.value))}
              />
              <span className='ss-eqband__label'>{b.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
