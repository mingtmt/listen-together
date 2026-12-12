import { useEffect, useRef } from 'react';
import { useSpectrum, type SpectrumFrame } from '@/core/hooks';
import { cx, vars } from '../lib';

type Variant = 'big' | 'player' | 'mini' | 'tray';

interface Look {
  /** Segment height + gap between segments (css px). */
  seg: number;
  gap: number;
  /** Gap between columns (css px). */
  colGap: number;
  /** Share of the canvas height used by the mirrored reflection (0..0.45). */
  mirror: number;
  peaks: boolean;
  /** Draw the unlit "LED slots". */
  slots: boolean;
  /** Colours from the bottom to the top of a column. */
  stops: [string, string, string];
  unlit: string;
  peak: string;
}

const LOOKS: Record<Variant, Look> = {
  // Dark LCD panel in the Room: neon pastel with a glossy reflection.
  big: {
    seg: 6,
    gap: 2,
    colGap: 3,
    mirror: 0.3,
    peaks: true,
    slots: true,
    stops: ['#8d89ff', '#ff74b1', '#ffe3f1'],
    unlit: 'rgba(185, 168, 255, 0.13)',
    peak: '#ffffff',
  },
  // Light panel inside the HaruPlayer window.
  player: {
    seg: 4,
    gap: 2,
    colGap: 2,
    mirror: 0,
    peaks: true,
    slots: true,
    stops: ['#a99cf3', '#ff74b1', '#e0488f'],
    unlit: '#ebe4fb',
    peak: '#c42a73',
  },
  // Title bar of the mini player.
  mini: {
    seg: 2,
    gap: 1,
    colGap: 1,
    mirror: 0,
    peaks: false,
    slots: true,
    stops: ['#a99cf3', '#ff74b1', '#e0488f'],
    unlit: 'rgba(141, 137, 214, 0.22)',
    peak: '#c42a73',
  },
  // System tray LCD (dark).
  tray: {
    seg: 2,
    gap: 1,
    colGap: 1,
    mirror: 0,
    peaks: false,
    slots: true,
    stops: ['#8d89ff', '#ff74b1', '#ffd3e7'],
    unlit: 'rgba(185, 168, 255, 0.16)',
    peak: '#ffffff',
  },
};

const DEFAULT_BINS: Record<Variant, number> = {
  big: 40,
  player: 32,
  mini: 10,
  tray: 8,
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Colour of row `t` (0 bottom .. 1 top) along the three gradient stops. */
function rowColor(stops: Look['stops'], t: number) {
  const [a, b, c] = stops.map(hexToRgb);
  const [from, to, k] = t < 0.55 ? [a, b, t / 0.55] : [b, c, (t - 0.55) / 0.45];
  const ch = (i: number) => Math.round(lerp(from[i], to[i], k));
  return `rgb(${ch(0)}, ${ch(1)}, ${ch(2)})`;
}

/**
 * Real-spectrum LED bars on a canvas: pastel gradient segments, falling peak
 * caps and (for the big variant) a mirrored reflection. Never re-renders React,
 * is DPR-aware, follows its size with a ResizeObserver and unsubscribes while it
 * is off-screen or the tab is hidden.
 */
export default function Spectrum({
  variant = 'player',
  bins,
  className,
}: {
  variant?: Variant;
  bins?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const count = bins ?? DEFAULT_BINS[variant];
  const spectrum = useSpectrum({ bins: count });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const look = LOOKS[variant];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const levels = new Float32Array(count);
    const peaks = new Float32Array(count);
    const holdUntil = new Float64Array(count);
    let real = true;
    let lastDraw = 0;
    let lastTick = performance.now();
    let rowColors: string[] = [];
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      const rows = Math.max(
        1,
        Math.floor(
          (canvas.height * (1 - look.mirror)) / ((look.seg + look.gap) * dpr)
        )
      );
      rowColors = Array.from({ length: rows }, (_, r) =>
        rowColor(look.stops, rows > 1 ? r / (rows - 1) : 0)
      );
      draw();
    };

    function draw() {
      const { width, height } = canvas!;
      ctx!.clearRect(0, 0, width, height);
      const rows = rowColors.length;
      const mainH = height * (1 - look.mirror);
      const rowPx = mainH / rows;
      const segPx = Math.max(1, rowPx - look.gap * dpr);
      const slot = width / count;
      const barW = Math.max(1, slot - look.colGap * dpr);
      const x0 = (slot - barW) / 2;
      const yOf = (r: number) => mainH - (r + 1) * rowPx + (rowPx - segPx);

      if (look.slots) {
        ctx!.globalAlpha = 1;
        ctx!.fillStyle = look.unlit;
        for (let r = 0; r < rows; r++) {
          const y = yOf(r);
          for (let c = 0; c < count; c++) {
            ctx!.fillRect(c * slot + x0, y, barW, segPx);
          }
        }
      }

      ctx!.globalAlpha = real ? 1 : 0.5; // dimmed while the spectrum is only a fake
      const lit = new Uint16Array(count);
      for (let c = 0; c < count; c++) {
        lit[c] = Math.min(rows, Math.round(levels[c] * rows));
      }
      for (let r = 0; r < rows; r++) {
        ctx!.fillStyle = rowColors[r];
        const y = yOf(r);
        for (let c = 0; c < count; c++) {
          if (r < lit[c]) ctx!.fillRect(c * slot + x0, y, barW, segPx);
        }
      }

      if (look.peaks) {
        ctx!.fillStyle = look.peak;
        for (let c = 0; c < count; c++) {
          const pr = Math.min(rows - 1, Math.round(peaks[c] * rows) - 1);
          if (pr >= lit[c] && pr >= 0) {
            ctx!.fillRect(c * slot + x0, yOf(pr), barW, segPx);
          }
        }
      }

      if (look.mirror > 0) {
        // Reflection: the lowest rows, flipped under the baseline, fading out.
        const refRows = Math.floor((height * look.mirror) / rowPx);
        for (let r = 0; r < refRows && r < rows; r++) {
          const fade = 0.3 * (1 - r / refRows);
          ctx!.globalAlpha = (real ? 1 : 0.5) * fade;
          ctx!.fillStyle = rowColors[r];
          const y = mainH + r * rowPx + look.gap * dpr * 0.5;
          for (let c = 0; c < count; c++) {
            if (r < lit[c]) ctx!.fillRect(c * slot + x0, y, barW, segPx);
          }
        }
      }
      ctx!.globalAlpha = 1;
    }

    const onFrame = (frame: SpectrumFrame) => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;
      real = frame.real;
      const n = Math.min(count, frame.bins.length);
      for (let i = 0; i < n; i++) {
        const v = frame.bins[i];
        levels[i] = v;
        if (v >= peaks[i]) {
          peaks[i] = v;
          holdUntil[i] = now + 380;
        } else if (now > holdUntil[i]) {
          peaks[i] = Math.max(v, peaks[i] - dt * 0.7);
        }
      }
      // prefers-reduced-motion: a calm ~4 fps readout instead of a 60 fps dance.
      if (reduce.matches && now - lastDraw < 250) return;
      lastDraw = now;
      draw();
    };

    // Subscribe only while on screen and the tab is visible.
    let unsubscribe: (() => void) | null = null;
    let inView = true;
    const sync = () => {
      const should = inView && !document.hidden;
      if (should && !unsubscribe) {
        lastTick = performance.now();
        unsubscribe = spectrum.subscribe(onFrame);
      } else if (!should && unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
    };
    const io = new IntersectionObserver((entries) => {
      inView = entries[entries.length - 1]?.isIntersecting ?? true;
      sync();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    resize();
    sync();

    return () => {
      unsubscribe?.();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [spectrum, variant, count]);

  return (
    <canvas
      ref={ref}
      className={cx('hs', `hs--${variant}`, className)}
      aria-hidden='true'
    />
  );
}

/** Frequency ruler under the big analyser (log scale, matches useSpectrum's default 30 Hz - 16 kHz). */
const TICKS: [string, number][] = [
  ['50', 50],
  ['100', 100],
  ['250', 250],
  ['500', 500],
  ['1k', 1000],
  ['2k', 2000],
  ['5k', 5000],
  ['10k', 10000],
];
const pos = (hz: number) => (Math.log(hz / 30) / Math.log(16000 / 30)) * 100;

export function FreqRuler() {
  return (
    <div className='hs-ruler' aria-hidden='true'>
      {TICKS.map(([label, hz]) => (
        <span key={hz} style={{ left: `${pos(hz)}%` }}>
          {label}
        </span>
      ))}
    </div>
  );
}

/**
 * Three segmented bass / mid / treble meters + a LIVE / simulated badge, driven
 * through CSS variables (no React re-render per frame).
 */
export function ToneMeters({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const spectrum = useSpectrum({ bins: 8 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let last = 0;
    let real: boolean | null = null;
    let unsubscribe: (() => void) | null = null;
    let inView = true;

    const onFrame = (f: SpectrumFrame) => {
      const now = performance.now();
      if (reduce.matches && now - last < 250) return;
      last = now;
      el.style.setProperty('--bass', f.bass.toFixed(3));
      el.style.setProperty('--mid', f.mid.toFixed(3));
      el.style.setProperty('--treble', f.treble.toFixed(3));
      if (f.real !== real) {
        real = f.real;
        el.dataset.real = String(f.real);
      }
    };
    const sync = () => {
      const should = inView && !document.hidden;
      if (should && !unsubscribe) unsubscribe = spectrum.subscribe(onFrame);
      else if (!should && unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
    };
    const io = new IntersectionObserver((entries) => {
      inView = entries[entries.length - 1]?.isIntersecting ?? true;
      sync();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      unsubscribe?.();
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [spectrum]);

  return (
    <div ref={ref} className={cx('hs-tones', className)} data-real='false'>
      {(
        [
          ['BASS', 'bass'],
          ['MID', 'mid'],
          ['TREBLE', 'treble'],
        ] as const
      ).map(([label, key]) => (
        <div key={key} className='hs-tone'>
          <span>{label}</span>
          <i style={vars({ '--v': `var(--${key}, 0)` })} />
        </div>
      ))}
      <span className='hs-live' role='status'>
        <b aria-hidden='true' />
        <span className='hs-live-on'>LIVE</span>
        <span className='hs-live-off'>MÔ PHỎNG</span>
      </span>
    </div>
  );
}
