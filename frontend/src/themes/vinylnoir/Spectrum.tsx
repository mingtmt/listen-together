import { useEffect, useRef } from 'react';
import { useSpectrum, type SpectrumFrame } from '@/core/hooks';

export type SpectrumVariant = 'bars' | 'curve' | 'ring';

interface Props {
  /** bars: hairline bars with vermilion peak ticks. curve: smooth filled curve. ring: radial bars around a record. */
  variant?: SpectrumVariant;
  bins?: number;
  minHz?: number;
  maxHz?: number;
  /** Overlay an oscilloscope trace (bars / curve only). */
  scope?: boolean;
  /** ring: inner radius as a fraction of the canvas half-size. */
  inner?: number;
  className?: string;
}

const CREAM = '239, 231, 218';
const HOT = '255, 74, 28';

/**
 * Canvas spectrum in the Vinyl Noir idiom: cream hairlines, vermilion peaks,
 * a vermilion scope trace. Never re-renders React: it subscribes to the shared
 * spectrum loop, only while it is on screen, and is DPR-aware.
 */
export default function Spectrum({
  variant = 'bars',
  bins = 32,
  minHz,
  maxHz,
  scope = false,
  inner = 0.72,
  className = '',
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const spectrum = useSpectrum({ bins, minHz, maxHz });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const peaks = new Float32Array(bins);
    let w = 1;
    let h = 1;
    let dpr = 1;
    let onScreen = true;
    let unsubscribe: (() => void) | null = null;
    let lastDraw = 0;

    const draw = (f: SpectrumFrame) => {
      const now = performance.now();
      // reduced motion: refresh a few times a second instead of every frame
      if (reduced.matches && now - lastDraw < 250) return;
      lastDraw = now;
      ctx.clearRect(0, 0, w, h);
      const fade = f.real ? 1 : 0.5;
      const n = Math.min(bins, f.bins.length);
      for (let i = 0; i < n; i++) {
        peaks[i] = Math.max(f.bins[i], peaks[i] - 0.014);
      }
      if (variant === 'ring')
        drawRing(ctx, f, peaks, n, w, h, dpr, inner, fade);
      else if (variant === 'curve')
        drawCurve(ctx, f, peaks, n, w, h, dpr, fade);
      else drawBars(ctx, f, peaks, n, w, h, dpr, fade);
      if (scope && variant !== 'ring' && f.waveform) {
        drawScope(ctx, f.waveform, w, h, dpr, fade);
      }
    };

    const start = () => {
      if (unsubscribe || !onScreen || document.hidden) return;
      unsubscribe = spectrum.subscribe(draw);
    };
    const stop = () => {
      unsubscribe?.();
      unsubscribe = null;
    };

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      canvas.width = w;
      canvas.height = h;
      lastDraw = 0;
      draw(spectrum.getSpectrumFrame());
    };
    resize();

    const resizeObs = new ResizeObserver(resize);
    resizeObs.observe(canvas);
    const visObs = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    visObs.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);
    start();

    return () => {
      stop();
      resizeObs.disconnect();
      visObs.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [spectrum, variant, bins, scope, inner]);

  return <canvas ref={ref} className={`vn-spec ${className}`} aria-hidden />;
}

function drawBars(
  ctx: CanvasRenderingContext2D,
  f: SpectrumFrame,
  peaks: Float32Array,
  n: number,
  w: number,
  h: number,
  dpr: number,
  fade: number
) {
  const slot = w / n;
  const lw = Math.min(2.5 * dpr, Math.max(dpr, slot * 0.34));
  // baseline hairline
  ctx.fillStyle = `rgba(${CREAM}, ${0.16 * fade})`;
  ctx.fillRect(0, h - dpr, w, dpr);
  const tick = Math.max(1.5 * dpr, 1);
  for (let i = 0; i < n; i++) {
    const x = Math.round(i * slot + (slot - lw) / 2);
    const bh = Math.max(dpr, Math.pow(f.bins[i], 0.9) * (h - tick - 2 * dpr));
    ctx.fillStyle = `rgba(${CREAM}, ${(0.45 + f.bins[i] * 0.5) * fade})`;
    ctx.fillRect(x, h - bh, lw, bh);
    const py =
      h - Math.max(dpr, Math.pow(peaks[i], 0.9) * (h - tick - 2 * dpr));
    if (peaks[i] > 0.03) {
      ctx.fillStyle = `rgba(${HOT}, ${fade})`;
      ctx.fillRect(x, Math.min(py - tick - dpr, h - bh - tick - dpr), lw, tick);
    }
  }
}

function drawCurve(
  ctx: CanvasRenderingContext2D,
  f: SpectrumFrame,
  peaks: Float32Array,
  n: number,
  w: number,
  h: number,
  dpr: number,
  fade: number
) {
  const pad = 3 * dpr;
  const top = pad + 3 * dpr;
  const xs = (i: number) => (i / Math.max(1, n - 1)) * w;
  const ys = (v: number) => h - pad - Math.pow(v, 0.9) * (h - pad - top);
  ctx.fillStyle = `rgba(${CREAM}, ${0.16 * fade})`;
  ctx.fillRect(0, h - pad, w, dpr);

  const path = new Path2D();
  path.moveTo(0, ys(f.bins[0]));
  for (let i = 1; i < n; i++) {
    const mx = (xs(i - 1) + xs(i)) / 2;
    const my = (ys(f.bins[i - 1]) + ys(f.bins[i])) / 2;
    path.quadraticCurveTo(xs(i - 1), ys(f.bins[i - 1]), mx, my);
  }
  path.lineTo(w, ys(f.bins[n - 1]));

  const fill = new Path2D(path);
  fill.lineTo(w, h - pad);
  fill.lineTo(0, h - pad);
  fill.closePath();
  const g = ctx.createLinearGradient(0, top, 0, h);
  g.addColorStop(0, `rgba(${CREAM}, ${0.34 * fade})`);
  g.addColorStop(1, `rgba(${CREAM}, 0)`);
  ctx.fillStyle = g;
  ctx.fill(fill);
  ctx.strokeStyle = `rgba(${CREAM}, ${0.9 * fade})`;
  ctx.lineWidth = dpr;
  ctx.lineJoin = 'round';
  ctx.stroke(path);

  // vermilion peak-hold pips on local maxima
  ctx.fillStyle = `rgba(${HOT}, ${fade})`;
  const r = 1.6 * dpr;
  for (let i = 1; i < n - 1; i++) {
    if (
      peaks[i] > 0.12 &&
      peaks[i] >= peaks[i - 1] &&
      peaks[i] > peaks[i + 1]
    ) {
      ctx.beginPath();
      ctx.arc(xs(i), ys(peaks[i]) - 4 * dpr, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawScope(
  ctx: CanvasRenderingContext2D,
  wave: Float32Array,
  w: number,
  h: number,
  dpr: number,
  fade: number
) {
  const m = wave.length;
  if (m < 2) return;
  ctx.strokeStyle = `rgba(${HOT}, ${0.85 * fade})`;
  ctx.lineWidth = 1.1 * dpr;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < m; i++) {
    const x = (i / (m - 1)) * w;
    const y = h * 0.5 - wave[i] * h * 0.42;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawRing(
  ctx: CanvasRenderingContext2D,
  f: SpectrumFrame,
  peaks: Float32Array,
  n: number,
  w: number,
  h: number,
  dpr: number,
  inner: number,
  fade: number
) {
  const cx = w / 2;
  const cy = h / 2;
  const half = Math.min(w, h) / 2;
  const r0 = half * inner;
  const span = half - r0 - 2 * dpr;

  // bass halo
  const halo = ctx.createRadialGradient(cx, cy, r0 * 0.96, cx, cy, half);
  halo.addColorStop(0, `rgba(${HOT}, ${0.22 * f.bass * fade})`);
  halo.addColorStop(1, `rgba(${HOT}, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // hairline guide circle
  ctx.strokeStyle = `rgba(${CREAM}, ${0.16 * fade})`;
  ctx.lineWidth = dpr;
  ctx.beginPath();
  ctx.arc(cx, cy, r0, 0, Math.PI * 2);
  ctx.stroke();

  // mirrored: bass at the top, treble meeting at the bottom
  const lw = Math.max(dpr, Math.min(2.2 * dpr, (Math.PI * r0) / n / 1.6));
  ctx.lineCap = 'butt';
  for (let i = 0; i < n; i++) {
    const len = Math.max(dpr * 1.5, Math.pow(f.bins[i], 0.9) * span);
    const pk = Math.max(len, Math.pow(peaks[i], 0.9) * span);
    for (const dir of [1, -1]) {
      const ang = -Math.PI / 2 + dir * (i / n) * Math.PI;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      ctx.strokeStyle = `rgba(${CREAM}, ${(0.4 + f.bins[i] * 0.55) * fade})`;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(cx + cos * r0, cy + sin * r0);
      ctx.lineTo(cx + cos * (r0 + len), cy + sin * (r0 + len));
      ctx.stroke();
      if (peaks[i] > 0.04) {
        ctx.strokeStyle = `rgba(${HOT}, ${fade})`;
        ctx.beginPath();
        ctx.moveTo(
          cx + cos * (r0 + pk + 2 * dpr),
          cy + sin * (r0 + pk + 2 * dpr)
        );
        ctx.lineTo(
          cx + cos * (r0 + pk + 4 * dpr),
          cy + sin * (r0 + pk + 4 * dpr)
        );
        ctx.stroke();
      }
    }
  }
}
