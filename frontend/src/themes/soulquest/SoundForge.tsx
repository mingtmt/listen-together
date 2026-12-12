import {
  useId,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { useEqualizer } from '@/core/hooks';
import { Sprite } from './Pixel';
import { btnGhostSm } from './cls';

const STEP = 0.5;
const BIG_STEP = 3;

const fmt = (v: number) =>
  v === 0
    ? '0'
    : `${v > 0 ? '+' : ''}${Number.isInteger(v) ? v : v.toFixed(1)}`;

const snap = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(v / STEP) * STEP));

interface StatBarProps {
  /** Centre frequency label ("62", "1k"). */
  label: string;
  value: number;
  min: number;
  max: number;
  disabled: boolean;
  onChange: (db: number) => void;
}

/**
 * One EQ band as a vertical segmented "stat" bar. A custom ARIA slider (arrow
 * keys, PageUp/PageDown, Home/End, drag, double-click to zero).
 */
function StatBar({ label, value, min, max, disabled, onChange }: StatBarProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const pct = ((value - min) / (max - min)) * 100;

  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r || r.height === 0) return;
    const ratio = 1 - (e.clientY - r.top) / r.height;
    onChange(snap(min + ratio * (max - min), min, max));
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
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
        next = value + BIG_STEP;
        break;
      case 'PageDown':
        next = value - BIG_STEP;
        break;
      case 'Home':
        next = min;
        break;
      case 'End':
        next = max;
        break;
      case '0':
        next = 0;
        break;
    }
    if (next === null) return;
    e.preventDefault();
    onChange(snap(next, min, max));
  };

  return (
    <div className='sq-stat' data-boost={value > 0} data-cut={value < 0}>
      <span className='sq-stat__val'>{fmt(value)}</span>
      <div
        ref={trackRef}
        className='sq-stat__track'
        role='slider'
        tabIndex={disabled ? -1 : 0}
        aria-label={`${label} Hz`}
        aria-orientation='vertical'
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${fmt(value)} dB`}
        aria-disabled={disabled}
        style={
          { '--p': `${pct}%`, '--a': `${Math.min(pct, 50)}%` } as CSSProperties
        }
        onKeyDown={onKey}
        onDoubleClick={() => !disabled && onChange(0)}
        onPointerDown={(e) => {
          if (disabled) return;
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.focus();
          fromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && fromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <span className='sq-stat__zero' aria-hidden />
        <span className='sq-stat__cap' aria-hidden />
      </div>
      <span className='sq-stat__hz' aria-hidden>
        {label}
      </span>
    </div>
  );
}

/** Arrow keys move the ♥ cursor through the preset menu. */
function onMenuKeys(e: KeyboardEvent<HTMLElement>) {
  if (
    ![
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Home',
      'End',
    ].includes(e.key)
  )
    return;
  const items = Array.from(
    e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')
  );
  const i = items.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  e.preventDefault();
  let to = i;
  if (e.key === 'Home') to = 0;
  else if (e.key === 'End') to = items.length - 1;
  else {
    const dir = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1;
    to = (i + dir + items.length) % items.length;
  }
  items[to].focus();
}

/**
 * SOUND FORGE: the equalizer as an RPG stat-allocation screen. 10 vertical
 * stat bars (dB), a POWER bar (preamp), a preset menu with a ♥ cursor and a
 * RESPEC button. All state is the local `useEqualizer` preference.
 */
export function SoundForge({
  headingTag = 'h2',
}: {
  headingTag?: 'h2' | 'h3';
}) {
  const eq = useEqualizer();
  const uid = useId();
  const off = !eq.enabled;
  const Heading = headingTag;
  const powerPct = ((eq.preamp - eq.minDb) / (eq.maxDb - eq.minDb)) * 100;

  return (
    <section
      className='sq-box sq-panel sq-forge'
      aria-labelledby={`${uid}-t`}
      data-off={off}
    >
      <div className='sq-forge__head'>
        <div className='min-w-0'>
          <p className='sq-eyebrow'>SOUND FORGE</p>
          <Heading className='sq-h2' id={`${uid}-t`}>
            Lò rèn âm thanh
          </Heading>
        </div>
        <div className='sq-forge__tools'>
          <label className='sq-check'>
            <input
              type='checkbox'
              checked={eq.enabled}
              onChange={(e) => eq.setEnabled(e.target.checked)}
            />
            <span>{eq.enabled ? 'ON · Đang bật' : 'OFF · Đang tắt'}</span>
          </label>
          <button type='button' className={btnGhostSm} onClick={eq.reset}>
            RESPEC · Đặt lại
          </button>
        </div>
      </div>

      <p className='sq-say sq-say--dim sq-forge__hint'>
        <span aria-hidden>* </span>
        {off
          ? 'Lò rèn đang nguội. Bật lên để chỉnh âm.'
          : 'Phân bổ điểm cho từng dải tần. Kéo thanh hoặc dùng phím mũi tên (PgUp/PgDn: ±3 dB).'}
      </p>

      <div className='sq-forge__body'>
        <div className='sq-forge__stats'>
          <div className='sq-forge__power'>
            <label className='sq-hpwrap'>
              <span className='sq-hpcap'>POWER</span>
              <span className='sq-forge__powerbar'>
                <input
                  type='range'
                  className='sq-hp sq-hp--power'
                  min={eq.minDb}
                  max={eq.maxDb}
                  step={STEP}
                  value={eq.preamp}
                  disabled={off}
                  aria-label='Độ khuếch đại (preamp)'
                  aria-valuetext={`${fmt(eq.preamp)} dB`}
                  style={{ '--v': `${powerPct}%` } as CSSProperties}
                  onChange={(e) => eq.setPreamp(Number(e.target.value))}
                />
              </span>
              <span className='sq-forge__db'>{fmt(eq.preamp)} dB</span>
            </label>
          </div>

          <div
            className='sq-forge__bands'
            role='group'
            aria-label='10 dải tần (dB)'
          >
            {eq.bands.map((b, i) => (
              <StatBar
                key={b.freq}
                label={b.label}
                value={b.gain}
                min={eq.minDb}
                max={eq.maxDb}
                disabled={off}
                onChange={(db) => eq.setBandGain(i, db)}
              />
            ))}
          </div>
          <p className='sq-forge__axis' aria-hidden>
            <span>BASS</span>
            <span>Hz</span>
            <span>TREBLE</span>
          </p>
        </div>

        <div className='sq-forge__menu'>
          <p className='sq-label'>Preset · Kỹ năng</p>
          <ul className='sq-forge__list' onKeyDown={onMenuKeys}>
            {eq.presetId === eq.customPresetId && (
              <li>
                <span
                  className='sq-forge__item sq-forge__item--custom'
                  aria-current='true'
                >
                  <Sprite name='heartRed' px={2} className='sq-forge__cursor' />
                  Tuỳ chỉnh
                </span>
              </li>
            )}
            {eq.presets.map((p) => (
              <li key={p.id}>
                <button
                  type='button'
                  className='sq-forge__item'
                  aria-pressed={eq.presetId === p.id}
                  disabled={off}
                  onClick={() => eq.applyPreset(p.id)}
                >
                  <Sprite name='heartRed' px={2} className='sq-forge__cursor' />
                  <span>{p.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
