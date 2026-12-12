/** Canvas helpers for the procedural wallpapers. */
import { clamp } from '../shared/seed';

export type Ctx = CanvasRenderingContext2D;

/** Live audio mood, 0..1 each (all zero when nothing plays or reactions are off). */
export interface WallpaperAudio {
  level: number;
  bass: number;
  mid: number;
  treble: number;
  /** 16 log-spaced bands (low -> high). */
  bins: Float32Array;
}

export const SILENT_AUDIO: WallpaperAudio = {
  level: 0,
  bass: 0,
  mid: 0,
  treble: 0,
  bins: new Float32Array(16),
};

export interface WallpaperFrame {
  /** Seconds since the wallpaper started (already scaled by motion). */
  t: number;
  dt: number;
  /** 0..1 beat pulse (0 when nothing plays). */
  energy: number;
  beat: number;
  playing: boolean;
  /** 1 normally, <1 when the user prefers reduced motion. */
  motion: number;
  /** Real spectrum summary (subtle reactions: rain, aurora, fire, wind, neon...). */
  audio: WallpaperAudio;
}

export interface WallpaperRuntime {
  resize(w: number, h: number): void;
  draw(ctx: Ctx, f: WallpaperFrame): void;
}

export type WallpaperFactory = (seed: number) => WallpaperRuntime;

export function offscreen(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.floor(w));
  c.height = Math.max(1, Math.floor(h));
  return [c, c.getContext('2d')!];
}

export function linear(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: ReadonlyArray<readonly [number, string]>
) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

/** Soft radial glow (use with globalCompositeOperation = 'lighter'). */
export function glow(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  rgb: string,
  alpha: number,
  core = 0.35
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(core, `rgba(${rgb},${alpha * 0.45})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Smooth 1D value noise in -1..1. */
export function noise1(x: number, seed = 0): number {
  const i = Math.floor(x);
  const f = x - i;
  const h = (n: number) => {
    const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  const u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}

export function roundRect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export const wrap = (v: number, max: number) => ((v % max) + max) % max;
export { clamp };
