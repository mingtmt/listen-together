import { useId, useMemo, useRef, type CSSProperties } from 'react';
import { useEqualizer } from '@/core/hooks';
import { responseDb, xToFreq } from './eqCurve';
import Spectrum from './Spectrum';
import { pad2 } from './utils';

const STEP = 0.5;
const TICKS = [0, 0.25, 0.5, 0.75, 1];

const fmt = (db: number) => {
  const r = Math.round(db * 2) / 2;
  if (r === 0) return '0';
  const s = Number.isInteger(r) ? String(Math.abs(r)) : Math.abs(r).toFixed(1);
  return `${r > 0 ? '+' : '−'}${s}`;
};

/**
 * Brass-capped vertical fader (role=slider): drag / tap the groove, arrow keys
 * (0.5 dB), PageUp/PageDown (3 dB), Home/End, Delete or double-click for 0 dB.
 */
function Fader({
  label,
  value,
  min,
  max,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  disabled: boolean;
  onChange: (db: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const frac = (value - min) / (max - min);
  const zero = (0 - min) / (max - min);
  const hi = Math.max(frac, zero);

  const fromPointer = (clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cap =
      parseFloat(getComputedStyle(el).getPropertyValue('--cap')) || 26;
    const t = Math.min(
      1,
      Math.max(0, (clientY - r.top - cap / 2) / (r.height - cap))
    );
    const db = Math.round((max - t * (max - min)) / STEP) * STEP;
    onChange(Math.min(max, Math.max(min, db)));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const big = 3;
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        next = value + STEP;
        break;
      case 'ArrowDown':
      case 'ArrowLeft':
        next = value - STEP;
        break;
      case 'PageUp':
        next = value + big;
        break;
      case 'PageDown':
        next = value - big;
        break;
      case 'Home':
        next = min;
        break;
      case 'End':
        next = max;
        break;
      case 'Delete':
      case 'Backspace':
        next = 0;
        break;
    }
    if (next === null) return;
    e.preventDefault();
    onChange(Math.min(max, Math.max(min, next)));
  };

  return (
    <div
      ref={ref}
      role='slider'
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-orientation='vertical'
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${fmt(value)} dB`}
      aria-disabled={disabled}
      className='vn-fader'
      style={
        {
          '--f': frac,
          '--hi': 1 - hi,
          '--span': Math.abs(frac - zero),
        } as CSSProperties
      }
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.focus();
        fromPointer(e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          fromPointer(e.clientY);
        }
      }}
      onDoubleClick={() => !disabled && onChange(0)}
      onKeyDown={disabled ? undefined : onKey}
    >
      <span className='vn-fader__groove' aria-hidden />
      <span className='vn-fader__fill' aria-hidden />
      <span className='vn-fader__cap' aria-hidden />
    </div>
  );
}

function Channel({
  name,
  readout,
  children,
  className = '',
}: {
  name: string;
  readout: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`vn-ch ${className}`}>
      <span className='vn-ch__read'>{readout}</span>
      {children}
      <span className='vn-ch__name'>{name}</span>
    </div>
  );
}

/** Live frequency-response curve, aligned to the fader columns. */
function Curve({
  freqs,
  gains,
  preamp,
  enabled,
}: {
  freqs: number[];
  gains: number[];
  preamp: number;
  enabled: boolean;
}) {
  const key = gains.join(',');
  const { line, area } = useMemo(() => {
    const N = 140;
    const pts: string[] = [];
    for (let i = 0; i <= N; i++) {
      const x = i / N;
      const db = enabled
        ? responseDb(freqs, gains, preamp, xToFreq(freqs, x))
        : 0;
      const y = Math.min(96, Math.max(4, 50 - db * (42 / 12)));
      pts.push(`${(x * 1000).toFixed(1)},${y.toFixed(2)}`);
    }
    const l = `M${pts.join(' L')}`;
    return { line: l, area: `${l} L1000,50 L0,50 Z` };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, preamp, enabled, freqs]);

  return (
    <div className={`vn-eqcurve ${enabled ? '' : 'is-off'}`}>
      <Spectrum
        variant='bars'
        bins={40}
        minHz={21.9}
        maxHz={22000}
        className='vn-eqcurve__spec'
      />
      <svg
        viewBox='0 0 1000 100'
        preserveAspectRatio='none'
        className='vn-eqcurve__svg'
        aria-hidden
      >
        <line className='vn-eqcurve__zero' x1='0' x2='1000' y1='50' y2='50' />
        <path className='vn-eqcurve__area' d={area} />
        <path className='vn-eqcurve__line' d={line} />
      </svg>
      {freqs.map((_, i) => {
        const top = 50 - (enabled ? gains[i] : 0) * (42 / 12);
        return (
          <i
            key={i}
            className='vn-eqcurve__dot'
            style={{
              left: `${(i + 0.5) * 10}%`,
              top: `${Math.min(96, Math.max(4, top))}%`,
            }}
            aria-hidden
          />
        );
      })}
    </div>
  );
}

/** Illuminated "EQ IN" key. */
function Switch({
  on,
  onChange,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type='button'
      role='switch'
      aria-checked={on}
      aria-label='Bật bộ chỉnh âm'
      className={`vn-eqsw ${on ? 'is-on' : ''}`}
      onClick={() => onChange(!on)}
    >
      <i className='vn-eqsw__lamp' aria-hidden />
      <span className='vn-eqsw__txt'>
        <b>{on ? 'EQ IN' : 'EQ OUT'}</b>
        <small>{on ? 'Đang chỉnh' : 'Bỏ qua'}</small>
      </span>
    </button>
  );
}

function Glyph({ gains }: { gains: number[] }) {
  const pts = gains
    .map((g, i) => `${(i / (gains.length - 1)) * 34 + 1},${6 - (g / 12) * 5.5}`)
    .join(' ');
  return (
    <svg viewBox='0 0 36 12' className='vn-preset__glyph' aria-hidden>
      <line x1='1' x2='35' y1='6' y2='6' className='vn-preset__zero' />
      <polyline points={pts} />
    </svg>
  );
}

/**
 * Studio console: preamp + 10 brass faders over a live analyser and the
 * response curve, an illuminated EQ IN key, and an editorial list of presets.
 */
export default function EqConsole({ className = '' }: { className?: string }) {
  const eq = useEqualizer();
  const uid = useId();
  const off = !eq.enabled;
  const gains = eq.bands.map((b) => b.gain);
  const freqs = eq.bands.map((b) => b.freq);

  return (
    <section
      className={`vn-eq ${off ? 'is-off' : ''} ${className}`}
      aria-labelledby={`${uid}-h`}
    >
      <span className='vn-eq__screw is-tl' aria-hidden />
      <span className='vn-eq__screw is-tr' aria-hidden />
      <span className='vn-eq__screw is-bl' aria-hidden />
      <span className='vn-eq__screw is-br' aria-hidden />

      <header className='vn-eq__head'>
        <div>
          <p className='vn-kicker'>EQ-10 · Graphic equaliser</p>
          <h3 id={`${uid}-h`} className='vn-eq__title'>
            Bộ chỉnh <em>âm</em>
          </h3>
        </div>
        <Switch on={eq.enabled} onChange={eq.setEnabled} />
      </header>

      <div className='vn-eq__rack'>
        <p className='vn-eq__unit vn-label' aria-hidden>
          dB
        </p>
        <Curve
          freqs={freqs}
          gains={gains}
          preamp={eq.preamp}
          enabled={eq.enabled}
        />

        <div className='vn-eq__scale' aria-hidden>
          {TICKS.map((t) => (
            <span
              key={t}
              className={t === 0.5 ? 'is-zero' : ''}
              style={{ '--t': t } as CSSProperties}
            >
              {fmt(eq.maxDb - t * (eq.maxDb - eq.minDb))}
            </span>
          ))}
        </div>

        <Channel name='Pre' readout={`${fmt(eq.preamp)}`} className='is-pre'>
          <Fader
            label='Preamp'
            value={eq.preamp}
            min={eq.minDb}
            max={eq.maxDb}
            disabled={off}
            onChange={eq.setPreamp}
          />
        </Channel>

        <span className='vn-eq__sep' aria-hidden />

        <div className='vn-eq__bands' role='group' aria-label='10 băng tần'>
          {eq.bands.map((b, i) => (
            <Channel key={b.freq} name={b.label} readout={fmt(b.gain)}>
              <Fader
                label={`${b.label} Hz`}
                value={b.gain}
                min={eq.minDb}
                max={eq.maxDb}
                disabled={off}
                onChange={(db) => eq.setBandGain(i, db)}
              />
            </Channel>
          ))}
        </div>
        <p className='vn-eq__hz vn-label' aria-hidden>
          Hz
        </p>
      </div>

      <div className='vn-eq__foot'>
        <p className='vn-note vn-note--inline'>
          {off
            ? 'Công tắc đang ở EQ OUT: âm thanh đi thẳng, không qua bộ chỉnh.'
            : 'Kéo cần gạt hoặc dùng phím mũi tên (0,5 dB), PgUp/PgDn (3 dB), nhấp đúp để về 0.'}
        </p>
        <button
          type='button'
          className='vn-btn vn-btn--ghost vn-btn--sm'
          onClick={eq.reset}
        >
          Đặt lại
        </button>
      </div>

      <div className='vn-eq__presets'>
        <p className='vn-side'>
          <span>Presets</span>
          <i aria-hidden />
        </p>
        <ol className='vn-presets'>
          {eq.presets.map((p, i) => (
            <li key={p.id}>
              <button
                type='button'
                className={`vn-preset ${eq.presetId === p.id ? 'is-on' : ''}`}
                aria-pressed={eq.presetId === p.id}
                disabled={off}
                onClick={() => eq.applyPreset(p.id)}
              >
                <span className='vn-preset__no'>No. {pad2(i + 1)}</span>
                <span className='vn-preset__name'>{p.label}</span>
                <Glyph gains={p.gains} />
              </button>
            </li>
          ))}
          {eq.presetId === eq.customPresetId && (
            <li>
              <span className='vn-preset is-on is-custom' aria-current='true'>
                <span className='vn-preset__no'>No. &mdash;</span>
                <span className='vn-preset__name'>Tuỳ chỉnh (Custom)</span>
                <Glyph gains={gains} />
              </span>
            </li>
          )}
        </ol>
      </div>
    </section>
  );
}
