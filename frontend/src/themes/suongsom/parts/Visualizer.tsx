import { useEffect, useRef } from 'react';
import { subscribeFrame } from '@/core/hooks/useBeat';
import { cx } from './cx';

const BAR_W = 4;
const GAP = 3;

/**
 * "cava"-style bars along the bottom of the desktop. YouTube audio can't be
 * analysed, so the heights are shaped from the simulated beat energy plus
 * per-bar noise, which reads as a live spectrum.
 */
export default function Visualizer({
  className,
  height = 56,
}: {
  className?: string;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let bars: number[] = [];
    let seeds: number[] = [];
    let w = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(height * dpr);
      const n = Math.max(8, Math.floor(w / (BAR_W + GAP)));
      bars = Array.from({ length: n }, (_, i) => bars[i] ?? 0);
      seeds = Array.from(
        { length: n },
        (_, i) => seeds[i] ?? Math.random() * 1000
      );
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let t = 0;
    const unsub = subscribeFrame((s) => {
      t += 0.016;
      const n = bars.length;
      const live = s.playing && !reduced;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, height);
      const offset = (w - n * (BAR_W + GAP) + GAP) / 2;
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1);
        // Bass-heavy on the left of centre, softer highs to the right; symmetric hump.
        const shape = 0.35 + 0.65 * Math.exp(-((x - 0.42) ** 2) / 0.09);
        const wobble =
          0.5 +
          0.5 *
            Math.sin(t * (2.1 + (seeds[i] % 3)) + seeds[i]) *
            Math.sin(t * 1.3 + i * 0.7);
        const target = live
          ? Math.min(
              1,
              shape * (0.18 + 0.82 * s.energy) * (0.45 + 0.75 * wobble)
            )
          : 0.03;
        bars[i] += (target - bars[i]) * (target > bars[i] ? 0.45 : 0.12);
        const h = Math.max(2, bars[i] * (height - 4));
        ctx.fillStyle = `rgba(226, 232, 246, ${0.28 + bars[i] * 0.5})`;
        ctx.beginPath();
        ctx.roundRect(offset + i * (BAR_W + GAP), height - h, BAR_W, h, 2);
        ctx.fill();
      }
    });

    return () => {
      unsub();
      ro.disconnect();
    };
  }, [height]);

  return (
    <canvas
      ref={canvasRef}
      className={cx('ss-viz', className)}
      style={{ height }}
      aria-hidden
    />
  );
}
