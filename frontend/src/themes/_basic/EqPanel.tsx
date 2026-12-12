import { useEqualizer } from '@/core/hooks';
import { btnGhost, card } from './styles';

/** Plain equalizer: toggle, preset select, preamp, 10 vertical band sliders, reset. */
export default function EqPanel() {
  const eq = useEqualizer();

  return (
    <section className={`${card} flex flex-col gap-3`}>
      <div className='flex flex-wrap items-center gap-3'>
        <h2 className='font-semibold'>Equalizer</h2>
        <label className='flex items-center gap-1 text-sm'>
          <input
            type='checkbox'
            checked={eq.enabled}
            onChange={(e) => eq.setEnabled(e.target.checked)}
          />
          Bật
        </label>
        <select
          className='rounded-md border border-slate-300 bg-white px-2 py-1 text-sm'
          value={eq.presetId}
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
        <button className={btnGhost} onClick={eq.reset}>
          Đặt lại
        </button>
      </div>

      <div
        className={`flex flex-col gap-3 ${eq.enabled ? '' : 'pointer-events-none opacity-40'}`}
      >
        <label className='flex items-center gap-2 text-sm'>
          <span className='w-16'>Preamp</span>
          <input
            type='range'
            className='flex-1'
            min={eq.minDb}
            max={eq.maxDb}
            step={0.5}
            value={eq.preamp}
            onChange={(e) => eq.setPreamp(Number(e.target.value))}
          />
          <span className='w-14 text-right font-mono text-xs'>
            {eq.preamp > 0 ? '+' : ''}
            {eq.preamp.toFixed(1)} dB
          </span>
        </label>

        <div className='flex justify-between gap-1 overflow-x-auto'>
          {eq.bands.map((b, i) => (
            <div
              key={b.freq}
              className='flex min-w-8 flex-1 flex-col items-center gap-1'
            >
              <span className='font-mono text-[10px] text-slate-500'>
                {b.gain > 0 ? '+' : ''}
                {b.gain.toFixed(1)}
              </span>
              <input
                type='range'
                aria-label={`${b.label} Hz`}
                className='h-28'
                style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                min={eq.minDb}
                max={eq.maxDb}
                step={0.5}
                value={b.gain}
                onChange={(e) => eq.setBandGain(i, Number(e.target.value))}
              />
              <span className='text-[10px] text-slate-600'>{b.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
