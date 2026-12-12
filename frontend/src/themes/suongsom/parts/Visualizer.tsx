import { useEffect, useRef } from 'react';
import { useSpectrum } from '@/core/hooks';
import { cx } from './cx';

const BAR_W = 4;
const GAP = 3;
const BINS = 64;

/**
 * "cava"-style bars along the bottom of the desktop, driven by the real audio
 * spectrum (`useSpectrum`). When there is no live audio the frame is a gentle
 * fake, drawn dimmer so it never looks like real signal.
 */
export default function Visualizer({
  className,
  height = 56,
}: {
  className?: string;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spectrum = useSpectrum({ bins: BINS });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let bars: number[] = [];
    let w = 0;
    let dpr = 1;

    const draw = (values: (i: number, n: number) => number, alpha: number) => {
      const n = bars.length;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, height);
      const offset = (w - n * (BAR_W + GAP) + GAP) / 2;
      for (let i = 0; i < n; i++) {
        const target = values(i, n);
        bars[i] += (target - bars[i]) * (target > bars[i] ? 0.5 : 0.14);
        const h = Math.max(2, bars[i] * (height - 4));
        ctx.fillStyle = `rgba(226, 232, 246, ${(0.28 + bars[i] * 0.5) * alpha})`;
        ctx.beginPath();
        ctx.roundRect(offset + i * (BAR_W + GAP), height - h, BAR_W, h, 2);
        ctx.fill();
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(height * dpr);
      const n = Math.max(8, Math.floor(w / (BAR_W + GAP)));
      bars = Array.from({ length: n }, (_, i) => bars[i] ?? 0);
      draw(() => 0.03, 1);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const unsub = spectrum.subscribe((frame) => {
      const live = frame.playing && !reduced;
      const src = frame.bins;
      draw(
        (i, n) => {
          if (!live) return 0.03;
          // Spread the log-spaced bins across the bar count (linear interp).
          const pos = (i / Math.max(1, n - 1)) * (src.length - 1);
          const lo = Math.floor(pos);
          const hi = Math.min(src.length - 1, lo + 1);
          const v = src[lo] + (src[hi] - src[lo]) * (pos - lo);
          return Math.min(1, Math.max(0.03, v));
        },
        frame.real ? 1 : 0.55
      );
    });

    return () => {
      unsub();
      ro.disconnect();
    };
  }, [height, spectrum]);

  return (
    <canvas
      ref={canvasRef}
      className={cx('ss-viz', className)}
      style={{ height }}
      aria-hidden
    />
  );
}
