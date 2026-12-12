import { useEffect, useRef } from 'react';
import { useSpectrum, type SpectrumFrame } from '@/core/hooks';
import type { RGB } from '../shared/color';
import { rgba, shade } from '../shared/color';
import { clamp } from '../shared/seed';
import { isLowPower } from '../shared/hooks';

/*
 * Real-spectrum visualizers of "Góc chill" (canvas 2D, transparent overlay):
 *  - SpectrumOverlay style 'bars': soft glowing rounded bars along the bottom
 *  - SpectrumOverlay style 'wave': oscilloscope line of the waveform
 *  - RingViz: radial bars around the now-playing disc
 * All of them subscribe to the shared spectrum loop (one rAF for everyone), draw only while
 * `active`, never touch React state per frame and fall back to the gentle fake frame
 * of `useSpectrum` when no live audio is available.
 */

type Draw = (
  c: CanvasRenderingContext2D,
  f: SpectrumFrame,
  w: number,
  h: number,
  now: number
) => void;

/** Sizes the canvas to its CSS box and calls `draw` once per spectrum frame. */
function useVizCanvas(
  ref: React.RefObject<HTMLCanvasElement | null>,
  active: boolean,
  bins: number,
  /** Changes whenever the drawer must be rebuilt (style, colors). */
  sig: string,
  makeDraw: () => Draw
) {
  const spectrum = useSpectrum({ bins, smoothing: 0.5 });
  const makeRef = useRef(makeDraw);
  useEffect(() => {
    makeRef.current = makeDraw;
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const draw = makeRef.current();
    const dpr = Math.min(window.devicePixelRatio || 1, isLowPower() ? 1 : 1.5);
    let w = 1;
    let h = 1;
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    fit();
    const clear = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    if (!active) {
      clear();
      return () => ro.disconnect();
    }
    const off = spectrum.subscribe((frame) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      draw(ctx, frame, w, h, performance.now());
    });
    return () => {
      off();
      ro.disconnect();
    };
  }, [ref, spectrum, active, sig]);
}

/* ------------------------------------------------------------------ bars */

function makeBars(rgb: RGB, bins: number): Draw {
  const peaks = new Float32Array(bins);
  const hold = new Float32Array(bins);
  const top = shade(rgb, 0.45);
  let last = 0;
  return (c, f, w, h, now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const n = Math.min(bins, f.bins.length);
    const margin = w * 0.03;
    const pitch = (w - margin * 2) / n;
    const bw = pitch * 0.58;
    const maxH = Math.max(40, h * 0.2);
    const base = h - Math.max(6, h * 0.012);
    const g = c.createLinearGradient(0, base - maxH, 0, base);
    g.addColorStop(0, rgba(top, 0.08));
    g.addColorStop(0.55, rgba(rgb, 0.45));
    g.addColorStop(1, rgba(top, 0.85));
    c.globalCompositeOperation = 'lighter';
    // Soft glow pass (wide, faint) then the crisp rounded bars.
    c.fillStyle = rgba(rgb, 0.1);
    for (let i = 0; i < n; i++) {
      const v = clamp(f.bins[i]);
      const bh = 2 + v * maxH;
      c.beginPath();
      c.roundRect(
        margin + i * pitch + pitch / 2 - bw * 1.35,
        base - bh * 1.12,
        bw * 2.7,
        bh * 1.12 + 4,
        bw
      );
      c.fill();
    }
    c.fillStyle = g;
    for (let i = 0; i < n; i++) {
      const v = clamp(f.bins[i]);
      const bh = 2 + v * maxH;
      const x = margin + i * pitch + (pitch - bw) / 2;
      c.beginPath();
      c.roundRect(x, base - bh, bw, bh, bw / 2);
      c.fill();
      // Peak dot.
      if (v >= peaks[i]) {
        peaks[i] = v;
        hold[i] = -0.25;
      } else {
        hold[i] += dt;
        if (hold[i] > 0) peaks[i] = Math.max(v, peaks[i] - hold[i] * 1.2 * dt);
      }
      c.fillStyle = rgba(top, 0.55);
      c.beginPath();
      c.arc(
        x + bw / 2,
        base - 4 - peaks[i] * maxH - 4,
        Math.max(1.2, bw * 0.22),
        0,
        Math.PI * 2
      );
      c.fill();
      c.fillStyle = g;
    }
    c.fillStyle = rgba(rgb, 0.18);
    c.fillRect(margin, base + 2, w - margin * 2, 1);
    c.globalCompositeOperation = 'source-over';
  };
}

/* ------------------------------------------------------------------ wave */

function makeWave(rgb: RGB): Draw {
  const pts = new Float32Array(128);
  let gain = 1;
  const top = shade(rgb, 0.5);
  return (c, f, w, h) => {
    const src = f.waveform;
    if (!src) return;
    let peak = 0.05;
    for (let i = 0; i < pts.length; i++) {
      pts[i] += (src[i] - pts[i]) * 0.55;
      peak = Math.max(peak, Math.abs(pts[i]));
    }
    // Auto gain: quiet passages still draw a readable line, loud ones don't clip.
    const target = f.playing ? Math.min(4, 0.85 / Math.max(peak, 0.1)) : 1;
    gain += (target - gain) * 0.04;
    const cy = h * 0.58;
    const amp = h * 0.16 * gain;
    const n = pts.length;
    const step = w / (n - 1);
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, rgba(rgb, 0));
    g.addColorStop(0.15, rgba(rgb, 0.85));
    g.addColorStop(0.5, rgba(top, 1));
    g.addColorStop(0.85, rgba(rgb, 0.85));
    g.addColorStop(1, rgba(rgb, 0));
    const path = () => {
      c.beginPath();
      c.moveTo(0, cy + pts[0] * amp);
      for (let i = 1; i < n - 1; i++) {
        const x = i * step;
        const mx = (x + (i + 1) * step) / 2;
        const my = (cy + pts[i] * amp + cy + pts[i + 1] * amp) / 2;
        c.quadraticCurveTo(x, cy + pts[i] * amp, mx, my);
      }
      c.lineTo(w, cy + pts[n - 1] * amp);
    };
    c.globalCompositeOperation = 'lighter';
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = g;
    path();
    c.globalAlpha = 0.16;
    c.lineWidth = 9;
    c.stroke();
    path();
    c.globalAlpha = 0.9;
    c.lineWidth = 1.8;
    c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = rgba(rgb, 0.14);
    c.fillRect(0, cy, w, 1);
    c.globalCompositeOperation = 'source-over';
  };
}

/* ------------------------------------------------------------------ ring */

function makeRing(rgb: RGB, bins: number, pad: number): Draw {
  const top = shade(rgb, 0.5);
  const N = bins * 2;
  let rot = 0;
  let last = 0;
  return (c, f, w, h, now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    rot += dt * (0.12 + f.level * 0.5);
    const s = Math.min(w, h);
    const cx = w / 2;
    const cy = h / 2;
    const r0 = s / 2 - pad + 3;
    const len = Math.max(4, pad - 5);
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    const pulse = clamp(f.bass);
    c.lineWidth = 1 + pulse * 2.2;
    c.strokeStyle = rgba(top, 0.25 + 0.4 * pulse);
    c.beginPath();
    c.arc(cx, cy, r0 - 1.5, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = Math.max(1.6, ((Math.PI * 2 * r0) / N) * 0.5);
    const nb = Math.min(bins, f.bins.length);
    for (let i = 0; i < N; i++) {
      // Mirrored left / right: bass at the top, treble at the bottom.
      const k = Math.min(nb - 1, i < bins ? i : N - 1 - i);
      const v = clamp(f.bins[k]);
      const a = -Math.PI / 2 + (i / N) * Math.PI * 2 + rot;
      const l = 1.5 + v * len;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      c.strokeStyle = rgba(v > 0.75 ? top : rgb, 0.35 + 0.6 * v);
      c.beginPath();
      c.moveTo(cx + cos * r0, cy + sin * r0);
      c.lineTo(cx + cos * (r0 + l), cy + sin * (r0 + l));
      c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
  };
}

/* ----------------------------------------------------------- components */

interface OverlayProps {
  style: 'bars' | 'wave';
  rgb: RGB;
  active: boolean;
}

/** Full-size overlay for the 'bars' and 'wave' styles. */
export function SpectrumOverlay({ style, rgb, active }: OverlayProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bins = isLowPower() ? 24 : 48;
  useVizCanvas(ref, active, bins, `${style}-${rgb.join(',')}`, () =>
    style === 'bars' ? makeBars(rgb, bins) : makeWave(rgb)
  );
  return (
    <canvas
      ref={ref}
      aria-hidden
      className='pointer-events-none absolute inset-0 size-full'
    />
  );
}

/** Radial bars around its parent (a square box, centered; `pad` px of room around the disc). */
export function RingViz({
  rgb,
  active,
  pad = 22,
}: {
  rgb: RGB;
  active: boolean;
  pad?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bins = isLowPower() ? 14 : 20;
  useVizCanvas(ref, active, bins, `${rgb.join(',')}-${pad}`, () =>
    makeRing(rgb, bins, pad)
  );
  return (
    <canvas
      ref={ref}
      aria-hidden
      className='pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'
      style={{
        width: `calc(100% + ${pad * 2}px)`,
        height: `calc(100% + ${pad * 2}px)`,
      }}
    />
  );
}
