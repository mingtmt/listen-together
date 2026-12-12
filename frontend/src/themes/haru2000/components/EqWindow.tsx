import { useId } from 'react';
import { Power, RotateCcw } from 'lucide-react';
import { useEqualizer } from '@/core/hooks';
import { cx, vars } from '../lib';
import Window from './Window';

const fmt = (db: number) => `${db > 0 ? '+' : ''}${db.toFixed(1)}`;

/** Smooth path through the band gains (Catmull-Rom -> cubic Bezier). */
function curvePath(points: [number, number][]) {
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x} ${c1y} ${c2x} ${c2y} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/** Small LCD with the live frequency-response curve of the 10 bands. */
function ResponseCurve({
  gains,
  min,
  max,
}: {
  gains: number[];
  min: number;
  max: number;
}) {
  const mid = 20;
  const amp = 16;
  const span = Math.max(Math.abs(min), Math.abs(max));
  const points = gains.map<[number, number]>((g, i) => [
    (i + 0.5) * (100 / gains.length),
    mid - (g / span) * amp,
  ]);
  const line = curvePath(points);
  const first = points[0];
  const last = points[points.length - 1];
  return (
    <svg
      className='he-curve-svg'
      viewBox='0 0 100 40'
      preserveAspectRatio='none'
      aria-hidden='true'
    >
      {[mid - amp / 2, mid + amp / 2].map((y) => (
        <line key={y} className='he-grid' x1='0' x2='100' y1={y} y2={y} />
      ))}
      <line className='he-zero-line' x1='0' x2='100' y1={mid} y2={mid} />
      <path
        className='he-curve-fill'
        d={`${line} L ${last[0]} ${mid} L ${first[0]} ${mid} Z`}
      />
      <path className='he-curve-line' d={line} />
      {points.map(([x, y]) => (
        <path key={x} className='he-curve-dot' d={`M ${x} ${y} h0`} />
      ))}
    </svg>
  );
}

interface FaderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  disabled: boolean;
  tone?: 'band' | 'pre';
  ariaLabel: string;
  onChange: (db: number) => void;
}

/**
 * One vertical fader: a native `<input type=range>` (keyboard + touch + screen
 * reader for free) laid over a segmented LED column and a pink cap.
 */
function Fader({
  label,
  value,
  min,
  max,
  disabled,
  tone = 'band',
  ariaLabel,
  onChange,
}: FaderProps) {
  const f = (value - min) / (max - min);
  const zero = (0 - min) / (max - min);
  return (
    <div className={cx('he-col', tone === 'pre' && 'he-col--pre')}>
      <output className='he-val' data-neg={value < 0}>
        {fmt(value)}
      </output>
      <div
        className='he-slot'
        data-sign={value > 0 ? 'up' : value < 0 ? 'down' : 'flat'}
        style={vars({
          '--f': f,
          '--lo': Math.min(f, zero),
          '--hi': Math.max(f, zero),
        })}
      >
        <input
          type='range'
          className='he-input'
          aria-label={ariaLabel}
          aria-orientation='vertical'
          aria-valuetext={`${fmt(value)} dB`}
          min={min}
          max={max}
          step={0.5}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          onDoubleClick={() => onChange(0)}
        />
        <span className='he-led' aria-hidden='true'>
          <span className='he-fill' />
        </span>
        <span className='he-zero' aria-hidden='true' />
        <span className='he-knob' aria-hidden='true' />
      </div>
      <span className='he-lab'>{label}</span>
    </div>
  );
}

/** The 10-band graphic equalizer (window body). */
export function EqPanel({ className }: { className?: string }) {
  const eq = useEqualizer();
  const selectId = useId();
  const off = !eq.enabled;
  const presetLabel =
    eq.presetId === eq.customPresetId
      ? 'Tuỳ chỉnh'
      : (eq.presets.find((p) => p.id === eq.presetId)?.label ?? '').replace(
          /\s*\(.*\)/,
          ''
        );

  return (
    <div className={cx('he', className)} data-on={eq.enabled}>
      <div className='he-top'>
        <button
          type='button'
          role='switch'
          aria-checked={eq.enabled}
          className='he-power'
          onClick={() => eq.setEnabled(!eq.enabled)}
        >
          <span className='he-power-led' aria-hidden='true' />
          <Power size={15} aria-hidden='true' />
          <span>{eq.enabled ? 'Bật' : 'Tắt'}</span>
        </button>
        <label className='he-preset' htmlFor={selectId}>
          <span className='he-sr'>Cài đặt sẵn</span>
          <select
            id={selectId}
            className='h-select h-select--sm'
            value={eq.presetId}
            disabled={off}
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
        </label>
        <button
          type='button'
          className='h-btn h-btn--ghost h-btn--sm'
          onClick={eq.reset}
        >
          <RotateCcw size={14} aria-hidden='true' /> Đặt lại
        </button>
      </div>

      <div className='he-scroll' tabIndex={-1}>
        <div className='he-deck' data-off={off}>
          <div className='he-row he-row--curve'>
            <div className='he-info h-lcd' aria-live='off'>
              <span className='h-lcd-dim'>PRESET</span>
              <span className='h-lcd-line h-lcd-pink'>{presetLabel}</span>
            </div>
            <div className='he-curve h-lcd'>
              <ResponseCurve
                gains={eq.bands.map((b) => b.gain)}
                min={eq.minDb}
                max={eq.maxDb}
              />
              <span className='he-curve-tag'>+{eq.maxDb}</span>
              <span className='he-curve-tag he-curve-tag--b'>{eq.minDb}</span>
            </div>
          </div>
          <div className='he-row he-row--faders'>
            <div className='he-scale' aria-hidden='true'>
              <span>dB</span>
              <div className='he-scale-axis'>
                {[1, 0.75, 0.5, 0.25, 0].map((t) => {
                  const db = eq.minDb + t * (eq.maxDb - eq.minDb);
                  return (
                    <i key={t} style={vars({ '--t': t })}>
                      {db > 0 ? '+' : ''}
                      {db}
                    </i>
                  );
                })}
              </div>
              <span />
            </div>
            <Fader
              tone='pre'
              label='PRE'
              ariaLabel='Preamp'
              value={eq.preamp}
              min={eq.minDb}
              max={eq.maxDb}
              disabled={off}
              onChange={eq.setPreamp}
            />
            <span className='he-divider' aria-hidden='true' />
            {eq.bands.map((b, i) => (
              <Fader
                key={b.freq}
                label={b.label}
                ariaLabel={`${b.label} Hz`}
                value={b.gain}
                min={eq.minDb}
                max={eq.maxDb}
                disabled={off}
                onChange={(db) => eq.setBandGain(i, db)}
              />
            ))}
          </div>
        </div>
      </div>
      <p className='he-hint'>
        {off
          ? 'Equalizer đang tắt: âm thanh gốc.'
          : 'Dùng phím mũi tên để chỉnh, bấm đúp để về 0 dB. Chỉ áp dụng cho riêng bạn.'}
      </p>
    </div>
  );
}

/** Retro "Graphic EQ" window around the panel. */
export default function EqWindow({
  className,
  collapsible = false,
  defaultCollapsed = false,
}: {
  className?: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
}) {
  return (
    <Window
      title='Graphic EQ'
      icon='eq'
      tone='pink'
      className={cx('he-window', className)}
      bodyClassName='he-body'
      collapsible={collapsible}
      defaultCollapsed={defaultCollapsed}
    >
      <EqPanel />
    </Window>
  );
}
