/*
 * Catalogue of beat effects. Each spawner returns one or more ActiveFx that
 * the engine draws on a 2D canvas (and, through `mod`, on the layer's own
 * transform / backdrop filter). Inspired by the effect families of JIZURA
 * (entrances, holds, exits, decorations, camera moves, screen effects).
 */
import { mixRgb, rgba, type RGB } from '../shared/color';
import { clamp, createRng, mixSeed, pick, type Rng } from '../shared/seed';

type Ctx = CanvasRenderingContext2D;

export interface Env {
  w: number;
  h: number;
  /** 1% of the shorter side in CSS px. */
  u: number;
  pal: RGB[];
  /** 0..1 strength of this particular beat (intensity x accent). */
  amp: number;
  reduced: boolean;
  beatMs: number;
  seed: number;
}

export interface Mods {
  sx: number;
  sy: number;
  zoom: number;
  hue: number;
  sat: number;
}

export interface ActiveFx {
  id: string;
  start: number;
  dur: number;
  draw?: (c: Ctx, p: number, env: Env, dt: number, now: number) => void;
  mod?: (p: number, env: Env, m: Mods, now: number) => void;
}

export interface Spawner {
  id: string;
  weight: number;
  /** Minimum stage.fxIntensity (0..1) for this effect. */
  minIntensity: number;
  /** Minimum number of beats before the same effect repeats. */
  cooldown: number;
  /** Counts towards the flash-per-second limiter. */
  bright?: boolean;
  downbeatOnly?: boolean;
  /** Still allowed (softened) when the user prefers reduced motion. */
  reducedOk?: boolean;
  spawn(env: Env, rng: Rng, now: number): ActiveFx[];
}

const easeOut = (x: number) => 1 - (1 - clamp(x)) ** 3;
const easeIn = (x: number) => clamp(x) ** 2.2;
const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const t = clamp(x) - 1;
  return 1 + (c1 + 1) * t * t * t + c1 * t * t;
};
const easeOutBounce = (x: number) => {
  const n1 = 7.5625;
  const d1 = 2.75;
  x = clamp(x);
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
};
const bell = (p: number) => Math.sin(Math.PI * clamp(p));

/** Soft-white tinted flash color (never pure white: smaller luminance jump). */
const flashColor = (env: Env, rng: Rng) =>
  mixRgb(pick(rng, env.pal), [255, 255, 255], 0.35);

/* ------------------------------ beat effects ------------------------------ */

const flash: Spawner = {
  id: 'flash',
  weight: 3,
  minIntensity: 0.15,
  cooldown: 2,
  bright: true,
  spawn(env, rng, now) {
    const col = flashColor(env, rng);
    const peak = Math.min(0.3, 0.1 + 0.2 * env.amp);
    return [
      {
        id: 'flash',
        start: now,
        dur: clamp(env.beatMs * 0.55, 180, 360),
        draw(c, p) {
          const a = peak * (p < 0.1 ? p / 0.1 : (1 - (p - 0.1) / 0.9) ** 2.2);
          const g = c.createRadialGradient(
            env.w / 2,
            env.h / 2,
            0,
            env.w / 2,
            env.h / 2,
            Math.hypot(env.w, env.h) * 0.6
          );
          g.addColorStop(0, rgba(col, a * 0.7));
          g.addColorStop(1, rgba(col, a));
          c.fillStyle = g;
          c.fillRect(0, 0, env.w, env.h);
        },
      },
    ];
  },
};

const ring: Spawner = {
  id: 'ring',
  weight: 4,
  minIntensity: 0.05,
  cooldown: 1,
  reducedOk: true,
  spawn(env, rng, now) {
    const count = 1 + (env.amp > 0.7 ? 1 : 0) + (rng() < 0.3 ? 1 : 0);
    const cx = rng() < 0.6 ? 0.5 : 0.15 + rng() * 0.7;
    const cy = rng() < 0.6 ? 0.5 : 0.15 + rng() * 0.7;
    const maxR = Math.hypot(env.w, env.h) * 0.55;
    const cols = Array.from({ length: count }, () => pick(rng, env.pal));
    const soft = env.reduced ? 0.4 : 1;
    return [
      {
        id: 'ring',
        start: now,
        dur: env.beatMs * (env.reduced ? 1.6 : 1.05),
        draw(c, p) {
          for (let i = 0; i < count; i++) {
            const q = clamp((p - i * 0.12) / (1 - i * 0.12));
            if (q <= 0) continue;
            const r = maxR * easeOut(q);
            const a = (1 - q) ** 1.6 * (0.3 + 0.45 * env.amp) * soft;
            const lw = env.u * (0.5 + 2.2 * (1 - q)) * (0.6 + env.amp * 0.6);
            c.lineWidth = lw * 3;
            c.strokeStyle = rgba(cols[i], a * 0.25);
            c.beginPath();
            c.arc(env.w * cx, env.h * cy, r, 0, 6.2832);
            c.stroke();
            c.lineWidth = lw;
            c.strokeStyle = rgba(cols[i], a);
            c.beginPath();
            c.arc(env.w * cx, env.h * cy, r, 0, 6.2832);
            c.stroke();
          }
        },
      },
    ];
  },
};

const shake: Spawner = {
  id: 'shake',
  weight: 2.5,
  minIntensity: 0.25,
  cooldown: 2,
  spawn(env, rng, now) {
    const ph = rng() * 100;
    return [
      {
        id: 'shake',
        start: now,
        dur: env.beatMs * 0.45,
        mod(p, e, m, t) {
          const k = (1 - p) ** 2 * e.u * (0.5 + 1.6 * env.amp);
          const s = t / 26 + ph;
          m.sx += Math.sin(s * 7.1) * k;
          m.sy += Math.cos(s * 9.3) * k * 0.7;
        },
      },
    ];
  },
};

const zoom: Spawner = {
  id: 'zoom',
  weight: 2,
  minIntensity: 0.3,
  cooldown: 3,
  spawn(env, rng, now) {
    const lines = Array.from({ length: 34 }, () => ({
      a: rng() * 6.2832,
      l: 0.5 + rng() * 0.9,
      w: 0.4 + rng() * 1.2,
    }));
    const col = flashColor(env, rng);
    return [
      {
        id: 'zoom',
        start: now,
        dur: env.beatMs * 0.55,
        mod(p, _e, m) {
          m.zoom += 0.035 * env.amp * (1 - p) ** 2;
        },
        draw(c, p) {
          const cx = env.w / 2;
          const cy = env.h / 2;
          const r0 = Math.min(env.w, env.h) * (0.22 + 0.2 * easeOut(p));
          const reach = Math.hypot(env.w, env.h) * 0.5;
          c.strokeStyle = rgba(col, (1 - p) ** 1.5 * 0.35 * env.amp);
          for (const l of lines) {
            c.lineWidth = l.w * env.u * 0.25;
            const a = r0 + (reach - r0) * 0.2 * l.l;
            const b = r0 + (reach - r0) * (0.3 + 0.7 * easeOut(p)) * l.l;
            c.beginPath();
            c.moveTo(cx + Math.cos(l.a) * a, cy + Math.sin(l.a) * a);
            c.lineTo(cx + Math.cos(l.a) * b, cy + Math.sin(l.a) * b);
            c.stroke();
          }
        },
      },
    ];
  },
};

const chroma: Spawner = {
  id: 'chroma',
  weight: 2,
  minIntensity: 0.3,
  cooldown: 2,
  spawn(env, _rng, now) {
    return [
      {
        id: 'chroma',
        start: now,
        dur: env.beatMs * 0.7,
        draw(c, p) {
          const wd = env.u * (2 + 9 * env.amp) * (1 - p) ** 1.5 * 2.4;
          const a = (1 - p) * (0.3 + 0.25 * env.amp);
          const l = c.createLinearGradient(0, 0, wd, 0);
          l.addColorStop(0, `rgba(255,30,90,${a})`);
          l.addColorStop(1, 'rgba(255,30,90,0)');
          c.fillStyle = l;
          c.fillRect(0, 0, wd, env.h);
          const r = c.createLinearGradient(env.w, 0, env.w - wd, 0);
          r.addColorStop(0, `rgba(30,220,255,${a})`);
          r.addColorStop(1, 'rgba(30,220,255,0)');
          c.fillStyle = r;
          c.fillRect(env.w - wd, 0, wd, env.h);
        },
      },
    ];
  },
};

const glitch: Spawner = {
  id: 'glitch',
  weight: 2,
  minIntensity: 0.4,
  cooldown: 3,
  bright: true,
  spawn(env, rng, now) {
    const seed = Math.floor(rng() * 1e9);
    return [
      {
        id: 'glitch',
        start: now,
        dur: Math.min(360, env.beatMs * 0.6),
        draw(c, p) {
          const step = Math.floor(p * 6);
          const r = createRng(mixSeed(seed, step));
          const n = 5 + Math.floor(r() * 8 * env.amp);
          const fade = 1 - p;
          for (let i = 0; i < n; i++) {
            const h = env.h * (0.01 + r() * 0.045);
            const y = r() * env.h;
            const w = env.w * (0.2 + r() * 0.6);
            const x = r() * (env.w - w);
            const col = r() < 0.2 ? ([255, 255, 255] as RGB) : pick(r, env.pal);
            c.fillStyle = rgba(col, Math.min(0.32, (0.12 + r() * 0.2) * fade));
            c.fillRect(x, y, w, h);
            // chromatic ghosts
            c.fillStyle = `rgba(255,30,90,${0.12 * fade})`;
            c.fillRect(x - env.u * 0.8, y, w, Math.max(1, h * 0.25));
            c.fillStyle = `rgba(30,220,255,${0.12 * fade})`;
            c.fillRect(x + env.u * 0.8, y + h * 0.5, w, Math.max(1, h * 0.25));
          }
        },
      },
    ];
  },
};

const confetti: Spawner = {
  id: 'confetti',
  weight: 2,
  minIntensity: 0.35,
  cooldown: 8,
  spawn(env, rng, now) {
    const n = Math.round(50 + 90 * env.amp);
    const mode = rng();
    const g = 55 * env.u;
    const parts = Array.from({ length: n }, (_, i) => {
      let x: number;
      let y: number;
      let vx: number;
      let vy: number;
      if (mode < 0.5) {
        // two cannons in the bottom corners
        const left = i % 2 === 0;
        x = left ? 0 : env.w;
        y = env.h;
        vx = (left ? 1 : -1) * (20 + rng() * 55) * env.u * 0.6;
        vy = -(45 + rng() * 55) * env.u;
      } else {
        // shower from the top
        x = rng() * env.w;
        y = -env.u * 4 - rng() * env.h * 0.3;
        vx = (rng() - 0.5) * 18 * env.u;
        vy = (5 + rng() * 25) * env.u;
      }
      return {
        x,
        y,
        vx,
        vy,
        rot: rng() * 6.28,
        vr: (rng() - 0.5) * 14,
        w: (0.7 + rng() * 1.1) * env.u * 0.8,
        h: (0.35 + rng() * 0.6) * env.u * 0.8,
        col: pick(rng, env.pal),
        flip: rng() * 6.28,
      };
    });
    return [
      {
        id: 'confetti',
        start: now,
        dur: 2600,
        draw(c, p, _e, dt) {
          const fade = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
          for (const q of parts) {
            q.vy += g * dt;
            q.vx *= Math.exp(-0.9 * dt);
            q.vy *= Math.exp(-0.5 * dt);
            q.x += q.vx * dt;
            q.y += q.vy * dt;
            q.rot += q.vr * dt;
            q.flip += 6 * dt;
            if (q.y > env.h + 20) continue;
            c.save();
            c.translate(q.x, q.y);
            c.rotate(q.rot);
            c.scale(1, Math.cos(q.flip));
            c.fillStyle = rgba(q.col, 0.9 * fade);
            c.fillRect(-q.w / 2, -q.h / 2, q.w, q.h);
            c.restore();
          }
        },
      },
    ];
  },
};

const stripes: Spawner = {
  id: 'stripes',
  weight: 1.6,
  minIntensity: 0.35,
  cooldown: 4,
  spawn(env, rng, now) {
    const n = 5 + Math.floor(rng() * 4);
    const dir = rng() < 0.5 ? 1 : -1;
    const bars = Array.from({ length: n }, (_, i) => ({
      y: (i / n) * 1.4 - 0.2 + rng() * 0.05,
      h: 0.05 + rng() * 0.12,
      d: i * 0.07,
      col: pick(rng, env.pal),
    }));
    return [
      {
        id: 'stripes',
        start: now,
        dur: env.beatMs * 1.3,
        draw(c, p) {
          c.save();
          c.translate(env.w / 2, env.h / 2);
          c.rotate(-0.35 * dir);
          const span = Math.hypot(env.w, env.h);
          for (const b of bars) {
            const q = clamp((p - b.d) / (1 - b.d));
            if (q <= 0 || q >= 1) continue;
            const x = dir * (easeOut(q) * 1.6 - 0.8) * span;
            c.fillStyle = rgba(b.col, 0.28 * bell(q) * (0.6 + env.amp * 0.4));
            c.fillRect(
              x - span * 0.35,
              (b.y - 0.5) * span,
              span * 0.7,
              b.h * span * 0.5
            );
          }
          c.restore();
        },
      },
    ];
  },
};

const strobe: Spawner = {
  id: 'strobe',
  weight: 1.4,
  minIntensity: 0.55,
  cooldown: 8,
  bright: true,
  downbeatOnly: true,
  spawn(env, rng, now) {
    // Two soft pulses; the gap keeps them well under 3 flashes per second.
    const gap = Math.max(380, env.beatMs * 0.5);
    const col = flashColor(env, rng);
    const peak = Math.min(0.24, 0.1 + 0.14 * env.amp);
    const pulse = (t: number) => {
      const x = t / 140;
      return x < 0 || x > 1 ? 0 : x < 0.25 ? x / 0.25 : 1 - (x - 0.25) / 0.75;
    };
    return [
      {
        id: 'strobe',
        start: now,
        dur: gap + 160,
        draw(c, p) {
          const t = p * (gap + 160);
          const a = peak * Math.max(pulse(t), pulse(t - gap));
          if (a <= 0.003) return;
          c.fillStyle = rgba(col, a);
          c.fillRect(0, 0, env.w, env.h);
        },
      },
    ];
  },
};

/* ------------------------------ bar effects ------------------------------ */

const scanlines: Spawner = {
  id: 'scanlines',
  weight: 1,
  minIntensity: 0.3,
  cooldown: 0,
  spawn(env, rng, now) {
    const bars = rng() < 0.5 ? 1 : 2;
    return [
      {
        id: 'scanlines',
        start: now,
        dur: env.beatMs * 4 * bars,
        draw(c, p, _e, _dt, t) {
          const a = bell(Math.min(1, p * 1.0)) ** 0.5 * (0.1 + 0.1 * env.amp);
          const gap = Math.max(3, env.u * 0.55);
          c.fillStyle = `rgba(0,0,0,${a * 1.6})`;
          const off = (t / 40) % gap;
          for (let y = off; y < env.h; y += gap)
            c.fillRect(0, y, env.w, gap * 0.38);
          // slow rolling bar
          const ry = ((t / 3200) % 1.3) * env.h * 1.3 - env.h * 0.15;
          const g = c.createLinearGradient(
            0,
            ry - env.h * 0.12,
            0,
            ry + env.h * 0.12
          );
          g.addColorStop(0, 'rgba(255,255,255,0)');
          g.addColorStop(0.5, `rgba(255,255,255,${a * 0.55})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g;
          c.fillRect(0, ry - env.h * 0.12, env.w, env.h * 0.24);
        },
      },
    ];
  },
};

const vignette: Spawner = {
  id: 'vignette',
  weight: 1.6,
  minIntensity: 0.05,
  cooldown: 0,
  reducedOk: true,
  spawn(env, rng, now) {
    const col = pick(rng, env.pal);
    const bars = rng() < 0.5 ? 1 : 2;
    return [
      {
        id: 'vignette',
        start: now,
        dur: env.beatMs * 4 * bars,
        draw(c, p, _e, _dt, t) {
          const env2 = Math.min(1, p / 0.12, (1 - p) / 0.12);
          const breath =
            0.5 +
            0.5 *
              Math.cos(
                ((t - 0) / env.beatMs) * 6.2832 * (env.reduced ? 0.25 : 0.5)
              );
          const diag = Math.hypot(env.w, env.h);
          const g = c.createRadialGradient(
            env.w / 2,
            env.h / 2,
            diag * (0.2 + 0.1 * breath),
            env.w / 2,
            env.h / 2,
            diag * 0.62
          );
          const a = (0.28 + 0.28 * breath) * (0.5 + env.amp * 0.5) * env2;
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(1, `rgba(0,0,0,${a})`);
          c.fillStyle = g;
          c.fillRect(0, 0, env.w, env.h);
          const g2 = c.createRadialGradient(
            env.w / 2,
            env.h / 2,
            diag * 0.3,
            env.w / 2,
            env.h / 2,
            diag * 0.6
          );
          g2.addColorStop(0, rgba(col, 0));
          g2.addColorStop(1, rgba(col, 0.16 * breath * env2));
          c.fillStyle = g2;
          c.fillRect(0, 0, env.w, env.h);
        },
      },
    ];
  },
};

const lightleak: Spawner = {
  id: 'lightleak',
  weight: 1.4,
  minIntensity: 0.2,
  cooldown: 0,
  reducedOk: true,
  spawn(env, rng, now) {
    const n = rng() < 0.4 ? 2 : 1;
    const blobs = Array.from({ length: n }, () => ({
      x: rng() < 0.5 ? 0 : 1,
      y: 0.1 + rng() * 0.8,
      r: 0.55 + rng() * 0.4,
      drift: (rng() - 0.5) * 0.3,
      col: mixRgb(pick(rng, env.pal), [255, 170, 90], 0.45),
    }));
    return [
      {
        id: 'lightleak',
        start: now,
        dur: env.beatMs * (env.reduced ? 6 : 3.6),
        draw(c, p) {
          c.globalCompositeOperation = 'lighter';
          const a =
            bell(p) ** 1.4 * (0.12 + 0.2 * env.amp) * (env.reduced ? 0.5 : 1);
          for (const b of blobs) {
            const cx = env.w * (b.x + (b.x ? -1 : 1) * p * 0.12);
            const cy = env.h * (b.y + b.drift * p);
            const r = Math.max(env.w, env.h) * b.r;
            const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
            g.addColorStop(0, rgba(b.col, a));
            g.addColorStop(0.5, rgba(b.col, a * 0.35));
            g.addColorStop(1, rgba(b.col, 0));
            c.fillStyle = g;
            c.fillRect(0, 0, env.w, env.h);
          }
          c.globalCompositeOperation = 'source-over';
        },
      },
    ];
  },
};

const hue: Spawner = {
  id: 'hue',
  weight: 1.2,
  minIntensity: 0.35,
  cooldown: 0,
  spawn(env, rng, now) {
    const dir = rng() < 0.5 ? -1 : 1;
    return [
      {
        id: 'hue',
        start: now,
        dur: env.beatMs * 2.5,
        mod(p, _e, m) {
          const k = bell(p);
          m.hue += dir * (18 + 28 * env.amp) * k;
          m.sat += 0.25 * k;
        },
      },
    ];
  },
};

/** Beat-scope effects chosen on every beat. */
export const BEAT_SPAWNERS: Spawner[] = [
  flash,
  ring,
  shake,
  zoom,
  chroma,
  glitch,
  confetti,
  stripes,
  strobe,
];
/** Lookup by id (used by the audio-reactive triggers of the engine). */
export const SPAWNER_BY_ID: Record<string, Spawner> = Object.fromEntries(
  BEAT_SPAWNERS.map((s) => [s.id, s])
);
/** Bar-scope effects chosen on the downbeat. */
export const BAR_SPAWNERS: Spawner[] = [scanlines, vignette, lightleak, hue];

/* ---------------------------- kinetic typography ---------------------------- */

const ENTER = [
  'slideL',
  'slideUp',
  'pop',
  'rotate',
  'letters',
  'zoomFar',
  'drop',
] as const;
const EXIT = ['fade', 'slideR', 'shrink', 'explode', 'rise'] as const;
const LOOK = ['fill', 'outline', 'duo', 'split'] as const;
const FONT = '800 {s}px Inter, "Segoe UI", system-ui, Arial, sans-serif';

/** Splits a track title into display words (brackets / "official video" noise removed). */
export function titleWords(title: string): string[] {
  const clean = title
    .replace(/[([{【「『][^)\]}】」』]*[)\]}】」』]/g, ' ')
    .replace(/\b(official|lyrics?|video|audio|mv|hd|4k|ft\.?|feat\.?)\b/gi, ' ')
    .replace(/[|•·~_*"“”]+/g, ' ')
    .replace(/\s+-\s+/g, ' ')
    .trim();
  const words = clean.split(/\s+/).filter(Boolean);
  return (words.length ? words : title.split(/\s+/).filter(Boolean)).map((w) =>
    w.toUpperCase()
  );
}

export function spawnWord(
  word: string,
  env: Env,
  rng: Rng,
  now: number
): ActiveFx {
  const enter = env.reduced ? 'fade' : pick(rng, ENTER);
  const exit = env.reduced ? 'fade' : pick(rng, EXIT);
  const look = pick(rng, LOOK);
  const col = pick(rng, env.pal);
  const col2 = pick(rng, env.pal);
  const spots = [
    [0.5, 0.5],
    [0.32, 0.38],
    [0.68, 0.62],
    [0.5, 0.72],
    [0.5, 0.3],
    [0.3, 0.62],
    [0.7, 0.4],
  ] as const;
  const [px, py] = pick(rng, spots);
  const angle = env.reduced ? 0 : (rng() - 0.5) * 0.18;
  const chars = Array.from(word);
  const scatter = chars.map(() => ({
    x: rng() - 0.5,
    y: rng() - 0.5,
    r: (rng() - 0.5) * 2,
  }));
  let sized = 0;
  let size = 0;
  let widths: number[] = [];
  let total = 0;
  const spacing = 0.04;

  return {
    id: 'kinetic',
    start: now,
    dur: Math.max(380, env.beatMs * 0.97),
    draw(c, p) {
      if (sized !== env.w + env.h * 1000) {
        sized = env.w + env.h * 1000;
        size = Math.min(
          env.h * 0.3,
          (env.w * 0.84) / (Math.max(3, chars.length) * 0.64)
        );
        c.font = FONT.replace('{s}', String(Math.round(size)));
        widths = chars.map((ch) => c.measureText(ch).width + size * spacing);
        total = widths.reduce((a, b) => a + b, 0);
      }
      const pe = 0.26;
      const ps = 0.78;
      const qi = clamp(p / pe);
      const qo = clamp((p - ps) / (1 - ps));
      let alpha =
        Math.min(1, qi * 2) *
        (exit === 'fade' ||
        exit === 'slideR' ||
        exit === 'rise' ||
        exit === 'explode'
          ? 1 - qo
          : 1);
      alpha *= env.reduced ? 0.5 : 0.92;
      if (alpha <= 0.01) return;

      let dx = 0;
      let dy = 0;
      let sc = 1;
      let rot = angle;
      switch (enter) {
        case 'slideL':
          dx -= (1 - easeOut(qi)) * env.w * 0.4;
          break;
        case 'slideUp':
          dy += (1 - easeOut(qi)) * env.h * 0.25;
          break;
        case 'pop':
          sc *= 0.25 + 0.75 * easeOutBack(qi);
          break;
        case 'rotate':
          rot += (1 - easeOut(qi)) * -0.7;
          sc *= 0.6 + 0.4 * easeOut(qi);
          break;
        case 'zoomFar':
          sc *= 1 + (1 - easeOut(qi)) * 2.4;
          break;
        case 'drop':
          dy -= (1 - easeOutBounce(qi)) * env.h * 0.4;
          break;
        default:
          break;
      }
      if (exit === 'slideR') dx += easeIn(qo) * env.w * 0.45;
      if (exit === 'shrink') sc *= 1 - easeIn(qo) * 0.85;
      if (exit === 'rise') dy -= easeIn(qo) * env.h * 0.22;

      c.save();
      c.translate(env.w * px + dx, env.h * py + dy);
      c.rotate(rot);
      c.scale(sc, sc);
      c.font = FONT.replace('{s}', String(Math.round(size)));
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.lineJoin = 'round';
      let x = -total / 2;
      chars.forEach((ch, i) => {
        let cx = x;
        let cy = 0;
        let ca = alpha;
        let cr = 0;
        if (enter === 'letters') {
          const q = clamp(qi * (1 + chars.length * 0.18) - i * 0.18);
          cy += (1 - easeOutBack(q)) * size * 0.9;
          ca *= Math.min(1, q * 3);
        }
        if (exit === 'explode') {
          const e = easeIn(qo);
          cx += scatter[i].x * size * 5 * e;
          cy += scatter[i].y * size * 5 * e;
          cr = scatter[i].r * e;
        }
        c.save();
        c.translate(cx + widths[i] / 2, cy);
        c.rotate(cr);
        const draw = (
          ox: number,
          oy: number,
          style: string,
          stroke = false,
          a = ca
        ) => {
          c.globalAlpha = a;
          if (stroke) {
            c.lineWidth = Math.max(1.5, size * 0.035);
            c.strokeStyle = style;
            c.strokeText(ch, ox - widths[i] / 2, oy);
          } else {
            c.fillStyle = style;
            c.fillText(ch, ox - widths[i] / 2, oy);
          }
        };
        if (look === 'fill') {
          c.shadowColor = rgba(col, 0.8);
          c.shadowBlur = size * 0.25;
          draw(0, 0, rgba(mixRgb(col, [255, 255, 255], 0.55)));
        } else if (look === 'outline') {
          draw(0, 0, rgba(mixRgb(col, [255, 255, 255], 0.5)), true);
        } else if (look === 'duo') {
          draw(size * 0.05, size * 0.05, rgba(col, 0.9));
          draw(0, 0, 'rgba(255,255,255,0.95)');
        } else {
          const off = size * 0.035 * (1 + (1 - qi) * 3);
          c.globalCompositeOperation = 'lighter';
          draw(-off, 0, 'rgba(255,40,100,0.85)');
          draw(off, 0, 'rgba(40,220,255,0.85)');
          draw(0, 0, rgba(col2, 0.7));
          c.globalCompositeOperation = 'source-over';
        }
        c.restore();
        x += widths[i];
      });
      c.restore();
      c.globalAlpha = 1;
    },
  };
}
