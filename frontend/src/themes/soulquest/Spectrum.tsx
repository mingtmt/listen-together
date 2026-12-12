import { useEffect, useRef } from 'react';
import { useSpectrum, type SpectrumFrame } from '@/core/hooks';
import { useReducedMotion } from './hooks';

interface SpectrumProps {
  /** Frequency bins requested from the analyser (grouped down if the canvas is narrow). */
  bins?: number;
  /** Size of one pixel block in CSS px. */
  cell?: number;
  /** Width of a bar in blocks (a one block gap separates bars). */
  barCells?: number;
  className?: string;
  /** Label for assistive tech; the canvas is decorative by default. */
  label?: string;
}

/** Block colour by height in the bar (0 = bottom, 1 = top). */
function toneAt(t: number) {
  if (t < 0.34) return '#4a2bc0';
  if (t < 0.62) return '#7c4dff';
  if (t < 0.85) return '#a98bff';
  return '#ff8a9c';
}
const IDLE = '#241455';
const CAP = '#ffffff';

/**
 * Pixel spectrum: segmented RPG "stat" bars drawn on a canvas, snapped to a
 * block grid with image smoothing off. Never re-renders React per frame: it
 * subscribes to the shared spectrum loop, and unsubscribes while the canvas is
 * off screen or the tab is hidden (so the analyser loop can stop entirely).
 */
export function Spectrum({
  bins = 32,
  cell = 4,
  barCells = 2,
  className = '',
  label,
}: SpectrumProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const spectrum = useSpectrum({ bins });
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    // geometry (device pixels), recomputed on resize
    let cellDev = 1;
    let cols = 1;
    let rows = 1;
    let n = 1;
    let left = 0; // device px
    let gap = 1;
    let peaks: number[] = [];
    let lastFrameAt = 0;
    let lastDraw: SpectrumFrame | null = null;

    const layout = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      canvas.width = w;
      canvas.height = h;
      cellDev = Math.max(2, Math.round(cell * dpr));
      gap = Math.max(1, Math.round(cellDev / 5));
      cols = Math.max(1, Math.floor(w / cellDev));
      rows = Math.max(1, Math.floor(h / cellDev));
      n = Math.max(1, Math.min(bins, Math.floor((cols + 1) / (barCells + 1))));
      const used = (n * (barCells + 1) - 1) * cellDev;
      left = Math.floor((w - used) / 2 / cellDev) * cellDev;
      peaks = new Array<number>(n).fill(0);
      ctx.imageSmoothingEnabled = false;
    };

    const draw = (frame: SpectrumFrame) => {
      lastDraw = frame;
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = frame.real ? 1 : 0.5; // dim while it is only a fake
      const src = frame.bins;
      const total = src.length;
      const barW = barCells * cellDev;
      const bodyH = cellDev - gap;
      for (let i = 0; i < n; i++) {
        // group source bins when the canvas has fewer bars than bins
        const from = Math.floor((i * total) / n);
        const to = Math.max(from + 1, Math.floor(((i + 1) * total) / n));
        let v = 0;
        for (let k = from; k < to; k++) if (src[k] > v) v = src[k];
        const lit = Math.min(rows, Math.round(Math.pow(v, 0.9) * rows));
        peaks[i] = lit >= peaks[i] ? lit : Math.max(lit, peaks[i] - 0.25);
        const x = left + i * (barCells + 1) * cellDev;
        // idle floor block so the bar is never invisible
        ctx.fillStyle = IDLE;
        ctx.fillRect(x, height - cellDev, barW, bodyH);
        for (let r = 0; r < lit; r++) {
          ctx.fillStyle = toneAt(r / rows);
          ctx.fillRect(x, height - (r + 1) * cellDev, barW, bodyH);
        }
        const cap = Math.round(peaks[i]);
        if (cap > lit && cap <= rows) {
          ctx.fillStyle = CAP;
          ctx.fillRect(x, height - cap * cellDev, barW, bodyH);
        }
      }
      ctx.globalAlpha = 1;
    };

    layout();
    draw(spectrum.getSpectrumFrame());

    // --- subscription follows visibility (off screen / hidden tab = off) ---
    let unsub: (() => void) | null = null;
    let onScreen = true;
    const frameGap = reduced ? 250 : 0;
    const sync = () => {
      const want = onScreen && !document.hidden;
      if (want && !unsub) {
        unsub = spectrum.subscribe((frame) => {
          if (frameGap) {
            const now = performance.now();
            if (now - lastFrameAt < frameGap) return;
            lastFrameAt = now;
          }
          draw(frame);
        });
      } else if (!want && unsub) {
        unsub();
        unsub = null;
      }
    };

    const resizeObs = new ResizeObserver(() => {
      layout();
      draw(lastDraw ?? spectrum.getSpectrumFrame());
    });
    resizeObs.observe(canvas);
    const io = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1]?.isIntersecting ?? true;
      sync();
    });
    io.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
      unsub?.();
      resizeObs.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [spectrum, bins, cell, barCells, reduced]);

  return (
    <canvas
      ref={ref}
      className={`sq-spectrum ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
