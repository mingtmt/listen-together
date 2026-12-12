import { useEffect, useRef } from 'react';
import { useSpectrum } from '@/core/hooks';

/** Simple canvas bar visualizer driven by the real spectrum (no React re-render per frame). */
export default function SpectrumBars({
  bins = 32,
  color = '#6366f1',
  className = 'h-24 w-full rounded-lg bg-slate-900',
}: {
  bins?: number;
  color?: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const spectrum = useSpectrum({ bins });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const unsubscribe = spectrum.subscribe((frame) => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = frame.real ? 1 : 0.5; // dimmed while it is only a fake
      ctx.fillStyle = color;
      const n = frame.bins.length;
      const slot = width / n;
      const gap = Math.max(1, slot * 0.2);
      for (let i = 0; i < n; i++) {
        const h = Math.max(1, frame.bins[i] * height);
        ctx.fillRect(i * slot + gap / 2, height - h, slot - gap, h);
      }
    });

    return () => {
      unsubscribe();
      observer.disconnect();
    };
  }, [spectrum, color]);

  return <canvas ref={ref} className={className} />;
}
