import { createRng } from '../shared/seed';
import {
  glow,
  linear,
  noise1,
  offscreen,
  wrap,
  type Ctx,
  type WallpaperFactory,
} from './draw';

/* ------------------------------------------------------------------ */
/* 4. Ocean sunset                                                     */
/* ------------------------------------------------------------------ */

export const oceanSunset: WallpaperFactory = (seed) => {
  const rng = createRng(seed);
  let W = 1;
  let H = 1;
  let u = 1;
  let sky: HTMLCanvasElement = offscreen(1, 1)[0];
  const clouds = Array.from({ length: 9 }, () => ({
    x: rng(),
    y: 0.08 + rng() * 0.38,
    w: 0.15 + rng() * 0.25,
    h: 0.015 + rng() * 0.03,
    v: 0.004 + rng() * 0.01,
    a: 0.25 + rng() * 0.35,
  }));
  const birds = Array.from({ length: 6 }, (_, i) => ({
    x: rng(),
    y: 0.2 + rng() * 0.2,
    v: 0.02 + rng() * 0.015,
    p: rng() * 6 + i,
    s: 0.6 + rng() * 0.7,
  }));
  const glints = Array.from({ length: 70 }, () => ({
    k: rng(),
    j: rng(),
    p: rng() * 6.28,
    sp: 1 + rng() * 3,
  }));

  return {
    resize(w, h) {
      W = w;
      H = h;
      u = Math.min(w, h * 1.6) / 100;
      [sky] = offscreen(w, h);
      const g = sky.getContext('2d')!;
      g.fillStyle = linear(g, 0, 0, 0, h * 0.58, [
        [0, '#2b1055'],
        [0.35, '#8a2e7a'],
        [0.65, '#f2623e'],
        [0.88, '#ffb347'],
        [1, '#ffe29a'],
      ]);
      g.fillRect(0, 0, w, h * 0.58);
    },
    draw(ctx: Ctx, f) {
      const { t } = f;
      const hy = H * 0.56;
      const sunX = W * 0.5;
      ctx.drawImage(sky, 0, 0);
      const pulse = 1 + f.energy * 0.05 + f.audio.level * 0.05;

      ctx.globalCompositeOperation = 'lighter';
      glow(
        ctx,
        sunX,
        hy,
        Math.max(W, H) * 0.55 * pulse,
        '255,150,80',
        0.35,
        0.2
      );
      glow(ctx, sunX, hy, 18 * u * pulse, '255,230,160', 0.9, 0.5);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fff1c0';
      ctx.beginPath();
      ctx.arc(sunX, hy, 8.5 * u, Math.PI, 0);
      ctx.fill();

      for (const c of clouds) {
        const x = wrap(c.x + t * c.v, 1.4) - 0.2;
        const cw = c.w * W;
        const cy = c.y * H;
        const g = ctx.createRadialGradient(x * W, cy, 0, x * W, cy, cw * 0.5);
        g.addColorStop(0, `rgba(255,170,120,${c.a})`);
        g.addColorStop(1, 'rgba(255,120,120,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x * W, cy, cw * 0.5, c.h * H * 1.4, 0, 0, 6.2832);
        ctx.fill();
      }

      // Birds.
      ctx.strokeStyle = 'rgba(40,10,40,0.7)';
      ctx.lineWidth = Math.max(1, u * 0.2);
      for (const b of birds) {
        const x = wrap(b.x + t * b.v, 1.2) - 0.1;
        const y = b.y + Math.sin(t * 0.4 + b.p) * 0.015;
        const flap = Math.sin(t * 6 + b.p) * 1.2 * b.s;
        ctx.beginPath();
        ctx.moveTo(x * W - 2.2 * u * b.s, y * H - flap * u);
        ctx.quadraticCurveTo(
          x * W - 1 * u * b.s,
          y * H - 0.6 * u * b.s,
          x * W,
          y * H
        );
        ctx.quadraticCurveTo(
          x * W + 1 * u * b.s,
          y * H - 0.6 * u * b.s,
          x * W + 2.2 * u * b.s,
          y * H - flap * u
        );
        ctx.stroke();
      }

      // Sea base.
      ctx.fillStyle = linear(ctx, 0, hy, 0, H, [
        [0, '#ff9a62'],
        [0.18, '#8c3a6b'],
        [1, '#1a1040'],
      ]);
      ctx.fillRect(0, hy, W, H - hy);

      // Sun glints.
      ctx.globalCompositeOperation = 'lighter';
      for (const g of glints) {
        const depth = g.k ** 1.4;
        const y = hy + depth * (H - hy);
        const spread = (0.02 + depth * 0.18) * W;
        const x =
          sunX +
          (g.j - 0.5) * spread * 2 +
          Math.sin(t * g.sp + g.p) * 3 * u * depth;
        const a =
          (0.15 + 0.6 * Math.abs(Math.sin(t * g.sp + g.p))) *
          (1 - depth * 0.55) *
          (1 + f.audio.treble * 0.7);
        ctx.fillStyle = `rgba(255,220,150,${a})`;
        ctx.fillRect(
          x,
          y,
          (1.5 + depth * 8) * u,
          Math.max(1, u * 0.18 * (0.5 + depth))
        );
      }
      ctx.globalCompositeOperation = 'source-over';

      // Wave layers.
      const layers = [
        { y: 0.64, amp: 0.012, k: 14, sp: 0.5, col: 'rgba(140,50,100,0.55)' },
        { y: 0.71, amp: 0.018, k: 9, sp: 0.7, col: 'rgba(80,36,110,0.6)' },
        { y: 0.79, amp: 0.026, k: 6, sp: 0.9, col: 'rgba(44,30,100,0.72)' },
        { y: 0.88, amp: 0.034, k: 4, sp: 1.1, col: 'rgba(24,22,80,0.85)' },
        { y: 0.97, amp: 0.04, k: 3, sp: 1.3, col: 'rgba(12,14,54,0.95)' },
      ];
      layers.forEach((l, i) => {
        const swell = 1 + f.energy * 0.12 + f.audio.bass * 0.3;
        ctx.fillStyle = l.col;
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 8) {
          const nx = x / W;
          const y =
            H * l.y +
            (Math.sin(nx * l.k * 3 + t * l.sp + i) * 0.6 +
              Math.sin(nx * l.k * 5.3 - t * l.sp * 1.4) * 0.4) *
              H *
              l.amp *
              swell;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W, H);
        ctx.fill();
        if (i === layers.length - 1) {
          ctx.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx.lineWidth = Math.max(1, u * 0.35);
          ctx.beginPath();
          for (let x = 0; x <= W; x += 8) {
            const nx = x / W;
            const y =
              H * l.y +
              (Math.sin(nx * l.k * 3 + t * l.sp + i) * 0.6 +
                Math.sin(nx * l.k * 5.3 - t * l.sp * 1.4) * 0.4) *
                H *
                l.amp *
                swell;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      });
    },
  };
};

/* ------------------------------------------------------------------ */
/* 5. Fireplace                                                        */
/* ------------------------------------------------------------------ */

interface Flame {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  r: number;
}

export const fireplace: WallpaperFactory = (seed) => {
  const rng = createRng(seed);
  let W = 1;
  let H = 1;
  let u = 1;
  let wall: HTMLCanvasElement = offscreen(1, 1)[0];
  const flames: Flame[] = [];
  const embers: Flame[] = [];
  let fx = 0; // fire center x
  let fy = 0; // fire base y
  let fw = 0; // opening width

  const spawn = (burst = 1) => {
    for (let i = 0; i < burst; i++) {
      flames.push({
        x: fx + (rng() - 0.5) * fw * 0.38,
        y: fy,
        vx: (rng() - 0.5) * 3 * u,
        vy: -(14 + rng() * 22) * u,
        life: 0,
        max: 0.7 + rng() * 0.9,
        r: (1.8 + rng() * 3.2) * u,
      });
    }
  };

  return {
    resize(w, h) {
      W = w;
      H = h;
      u = Math.min(w, h * 1.5) / 100;
      fx = w / 2;
      fw = Math.min(w * 0.7, 62 * u);
      fy = h * 0.8;
      flames.length = 0;
      embers.length = 0;
      [wall] = offscreen(w, h);
      const g = wall.getContext('2d')!;
      g.fillStyle = '#1c0f0b';
      g.fillRect(0, 0, w, h);
      // Brick wall.
      const bh = 3.4 * u;
      const bw = 7.5 * u;
      const r2 = createRng(seed + 1);
      for (let row = 0; row * bh < h; row++) {
        for (let x = -(row % 2) * bw * 0.5; x < w; x += bw) {
          const l = 14 + r2() * 8;
          g.fillStyle = `hsl(${12 + r2() * 8},${38 + r2() * 12}%,${l}%)`;
          g.fillRect(x + 0.5, row * bh + 0.5, bw - 1.2, bh - 1.2);
        }
      }
      // Mantel.
      const mw = fw + 22 * u;
      const mx = w / 2 - mw / 2;
      g.fillStyle = linear(g, 0, h * 0.18, 0, h * 0.18 + 5 * u, [
        [0, '#6b4226'],
        [1, '#3b2214'],
      ]);
      g.fillRect(mx - 3 * u, h * 0.18, mw + 6 * u, 4.5 * u);
      // Opening frame (stone) + dark interior.
      g.fillStyle = '#2a1a14';
      g.fillRect(mx, h * 0.18 + 4.5 * u, mw, h - h * 0.18);
      g.fillStyle = '#0a0504';
      const ox = w / 2 - fw / 2;
      g.beginPath();
      g.moveTo(ox, h);
      g.lineTo(ox, fy - 22 * u);
      g.quadraticCurveTo(ox, fy - 42 * u, w / 2, fy - 42 * u);
      g.quadraticCurveTo(ox + fw, fy - 42 * u, ox + fw, fy - 22 * u);
      g.lineTo(ox + fw, h);
      g.fill();
      // Candles on the mantel.
      for (const dx of [-fw * 0.42, fw * 0.42]) {
        g.fillStyle = '#e8dcc0';
        g.fillRect(w / 2 + dx - u * 0.9, h * 0.18 - 7 * u, u * 1.8, 7 * u);
      }
      // Frame on the mantel.
      g.fillStyle = '#3b2a1a';
      g.fillRect(w / 2 - 6 * u, h * 0.18 - 12 * u, 12 * u, 11 * u);
      g.fillStyle = linear(g, 0, h * 0.18 - 11 * u, 0, h * 0.18 - 2 * u, [
        [0, '#6b3a5a'],
        [1, '#c2603a'],
      ]);
      g.fillRect(w / 2 - 5 * u, h * 0.18 - 11 * u, 10 * u, 9 * u);
      // Logs.
      g.fillStyle = '#2a140a';
      g.beginPath();
      g.ellipse(
        fx - fw * 0.12,
        fy + 2 * u,
        fw * 0.3,
        3.2 * u,
        -0.08,
        0,
        6.2832
      );
      g.fill();
      g.beginPath();
      g.ellipse(fx + fw * 0.14, fy + 1 * u, fw * 0.28, 3 * u, 0.1, 0, 6.2832);
      g.fill();
    },
    draw(ctx: Ctx, f) {
      const { t, dt } = f;
      ctx.drawImage(wall, 0, 0);
      const au = f.audio;
      // The fire flickers with the bass.
      const flick =
        0.85 +
        (0.15 + au.bass * 0.15) * noise1(t * (6 + au.bass * 6), 7) +
        f.energy * 0.12 +
        au.bass * 0.22;

      // Coal bed glow.
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, fx, fy + 1 * u, fw * 0.45, '255,80,20', 0.45 * flick);

      const rate = (50 + f.energy * 36 + au.bass * 55) * dt * f.motion;
      let n = rate;
      while (n > 0) {
        if (n >= 1 || rng() < n) spawn(1);
        n -= 1;
      }
      for (let i = flames.length - 1; i >= 0; i--) {
        const p = flames[i];
        p.life += dt;
        if (p.life > p.max) {
          flames.splice(i, 1);
          continue;
        }
        const k = p.life / p.max;
        p.vx += Math.sin(t * 5 + p.y * 0.05 + i) * 6 * u * dt;
        p.x += p.vx * dt + (fx - p.x) * dt * 0.8;
        p.y += p.vy * dt;
        const r = p.r * (1 - k * 0.75) * (1 + f.energy * 0.15);
        // yellow-white core -> orange -> red.
        const rgb =
          k < 0.2 ? '255,210,110' : k < 0.55 ? '255,130,30' : '200,40,15';
        glow(ctx, p.x, p.y, r * 2, rgb, (1 - k) * 0.42, 0.3);
      }

      // Embers.
      if (rng() < (12 + au.level * 14) * dt * f.motion) {
        embers.push({
          x: fx + (rng() - 0.5) * fw * 0.5,
          y: fy - 4 * u,
          vx: (rng() - 0.5) * 6 * u,
          vy: -(10 + rng() * 22) * u,
          life: 0,
          max: 2 + rng() * 3,
          r: (0.2 + rng() * 0.4) * u,
        });
      }
      for (let i = embers.length - 1; i >= 0; i--) {
        const p = embers[i];
        p.life += dt;
        if (p.life > p.max) {
          embers.splice(i, 1);
          continue;
        }
        p.x += (p.vx + Math.sin(t * 2 + i) * 4 * u) * dt;
        p.y += p.vy * dt;
        const a = (1 - p.life / p.max) * (0.6 + 0.4 * Math.sin(t * 20 + i));
        ctx.fillStyle = `rgba(255,${150 + 80 * (1 - p.life / p.max)},60,${a})`;
        ctx.fillRect(p.x, p.y, p.r * 2, p.r * 2);
      }

      // Room lit by the fire.
      glow(
        ctx,
        fx,
        fy - 8 * u,
        Math.max(W, H) * 0.8,
        '255,110,40',
        0.2 * flick,
        0.25
      );
      ctx.globalCompositeOperation = 'source-over';

      // Candle flames.
      ctx.globalCompositeOperation = 'lighter';
      for (const dx of [-fw * 0.42, fw * 0.42]) {
        const cy = H * 0.18 - 8.4 * u;
        const fl = 0.7 + 0.3 * noise1(t * 8 + dx, 2) + au.treble * 0.2;
        glow(ctx, W / 2 + dx, cy, 6 * u * fl, '255,200,100', 0.7);
      }
      ctx.globalCompositeOperation = 'source-over';

      // Vignette.
      const vg = ctx.createRadialGradient(
        W / 2,
        H * 0.6,
        Math.min(W, H) * 0.25,
        W / 2,
        H * 0.6,
        Math.max(W, H) * 0.75
      );
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(8,2,0,0.7)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    },
  };
};

/* ------------------------------------------------------------------ */
/* 6. Sakura                                                           */
/* ------------------------------------------------------------------ */

export const sakura: WallpaperFactory = (seed) => {
  const rng = createRng(seed);
  let W = 1;
  let H = 1;
  let u = 1;
  let scene: HTMLCanvasElement = offscreen(1, 1)[0];
  type Petal = {
    x: number;
    y: number;
    s: number;
    rot: number;
    vr: number;
    vy: number;
    ph: number;
    sway: number;
    c: number;
  };
  let petals: Petal[] = [];
  const mkPetal = (top: boolean): Petal => ({
    x: rng() * 1.3 - 0.15,
    y: top ? -0.05 : rng(),
    s: 0.6 + rng() * 1,
    rot: rng() * 6.28,
    vr: (rng() - 0.5) * 3,
    vy: 0.03 + rng() * 0.05,
    ph: rng() * 6.28,
    sway: 0.02 + rng() * 0.05,
    c: Math.floor(rng() * 3),
  });
  const PET = ['255,196,214', '255,170,200', '255,225,235'];

  return {
    resize(w, h) {
      W = w;
      H = h;
      u = Math.min(w, h * 1.6) / 100;
      petals = Array.from({ length: Math.round((w * h) / 14000) + 24 }, () =>
        mkPetal(false)
      );
      [scene] = offscreen(w, h);
      const g = scene.getContext('2d')!;
      g.fillStyle = linear(g, 0, 0, 0, h, [
        [0, '#2f1a52'],
        [0.45, '#b45a9c'],
        [0.75, '#f6a6b8'],
        [1, '#ffd8c9'],
      ]);
      g.fillRect(0, 0, w, h);
      // Moon/sun
      glow(g, w * 0.72, h * 0.26, 18 * u, '255,235,240', 0.5);
      g.fillStyle = '#fff3f0';
      g.beginPath();
      g.arc(w * 0.72, h * 0.26, 5.5 * u, 0, 6.2832);
      g.fill();
      // Mountains in mist.
      const mt = (
        base: number,
        amp: number,
        col: string,
        rough: number,
        off: number
      ) => {
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= w; x += 6)
          g.lineTo(x, base + noise1(x / (w * rough) + off, seed) * amp);
        g.lineTo(w, h);
        g.fill();
      };
      mt(h * 0.66, h * 0.07, 'rgba(120,70,130,0.55)', 0.3, 0);
      mt(h * 0.74, h * 0.06, 'rgba(90,50,110,0.7)', 0.22, 4);
      mt(h * 0.84, h * 0.05, 'rgba(60,32,80,0.9)', 0.18, 9);
      // Branches + blossoms from the top corners.
      const r2 = createRng(seed + 3);
      const branch = (
        x: number,
        y: number,
        ang: number,
        len: number,
        wd: number,
        depth: number
      ) => {
        if (depth === 0 || len < 4) {
          // blossom cluster
          for (let i = 0; i < 4; i++) {
            const bx = x + (r2() - 0.5) * 5 * u;
            const by = y + (r2() - 0.5) * 4 * u;
            const br = (0.5 + r2() * 1.1) * u;
            const col = r2() > 0.5 ? '255,170,200' : '255,206,222';
            glow(g, bx, by, br * 1.5, col, 0.8, 0.7);
          }
          return;
        }
        const nx = x + Math.cos(ang) * len;
        const ny = y + Math.sin(ang) * len;
        g.strokeStyle = '#2a1230';
        g.lineWidth = wd;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          (x + nx) / 2 + (r2() - 0.5) * len * 0.3,
          (y + ny) / 2 + (r2() - 0.5) * len * 0.3,
          nx,
          ny
        );
        g.stroke();
        const forks = 2 + (r2() > 0.8 ? 1 : 0);
        for (let i = 0; i < forks; i++) {
          branch(
            nx,
            ny,
            ang + (r2() - 0.5) * 1.2,
            len * (0.62 + r2() * 0.15),
            wd * 0.66,
            depth - 1
          );
        }
      };
      branch(-2 * u, h * 0.1, 0.25, 26 * u, 2.4 * u, 6);
      branch(-2 * u, h * 0.32, -0.1, 22 * u, 1.8 * u, 5);
      branch(w + 2 * u, h * 0.05, Math.PI - 0.3, 24 * u, 2.2 * u, 6);
    },
    draw(ctx: Ctx, f) {
      const { t, dt } = f;
      ctx.drawImage(scene, 0, 0);
      // Wind gusts with the treble; petals fall a bit faster when it is loud.
      const wind = Math.sin(t * 0.25) * 0.03 + 0.03 + f.audio.treble * 0.14;
      for (const p of petals) {
        p.y += p.vy * dt * (1 + f.energy * 0.6 + f.audio.level * 0.3);
        p.x +=
          (wind +
            Math.sin(t * 0.9 + p.ph) * p.sway * (1 + f.audio.treble * 1.4)) *
          dt;
        p.rot += p.vr * dt;
        if (p.y > 1.06 || p.x > 1.2) Object.assign(p, mkPetal(true));
        const x = p.x * W;
        const y = p.y * H;
        const sz = p.s * 1.4 * u;
        const flip = Math.cos(t * 1.7 + p.ph);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.rot);
        ctx.scale(1, 0.45 + Math.abs(flip) * 0.55);
        ctx.fillStyle = `rgba(${PET[p.c]},${0.78 + flip * 0.15})`;
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.bezierCurveTo(sz * 0.9, -sz * 0.7, sz * 0.8, sz * 0.5, 0, sz);
        ctx.bezierCurveTo(-sz * 0.8, sz * 0.5, -sz * 0.9, -sz * 0.7, 0, -sz);
        ctx.fill();
        ctx.restore();
      }
      // Soft light haze.
      ctx.globalCompositeOperation = 'lighter';
      glow(
        ctx,
        W * 0.72,
        H * 0.26,
        Math.max(W, H) * 0.5,
        '255,180,200',
        0.12 + f.energy * 0.04 + f.audio.level * 0.05,
        0.2
      );
      ctx.globalCompositeOperation = 'source-over';
    },
  };
};

/* ------------------------------------------------------------------ */
/* 7. Neon city (synthwave)                                            */
/* ------------------------------------------------------------------ */

export const neonCity: WallpaperFactory = (seed) => {
  const rng = createRng(seed);
  let W = 1;
  let H = 1;
  let u = 1;
  let sky: HTMLCanvasElement = offscreen(1, 1)[0];
  const stars = Array.from({ length: 90 }, () => ({
    x: rng(),
    y: rng() * 0.45,
    p: rng() * 6.28,
  }));
  let hz = 0;
  const buildings: { x: number; w: number; h: number; win: number[] }[] = [];

  return {
    resize(w, h) {
      W = w;
      H = h;
      u = Math.min(w, h * 1.6) / 100;
      hz = h * 0.6;
      [sky] = offscreen(w, h);
      const g = sky.getContext('2d')!;
      g.fillStyle = linear(g, 0, 0, 0, hz, [
        [0, '#0d0221'],
        [0.55, '#3a0a66'],
        [1, '#c2185b'],
      ]);
      g.fillRect(0, 0, w, hz);
      g.fillStyle = '#0a0118';
      g.fillRect(0, hz, w, h - hz);
      buildings.length = 0;
      const r2 = createRng(seed + 7);
      let x = 0;
      while (x < w) {
        const bw = (3 + r2() * 7) * u;
        const bh = (5 + r2() ** 2 * 22) * u;
        buildings.push({
          x,
          w: bw,
          h: bh,
          win: Array.from({ length: 12 }, () => r2()),
        });
        x += bw + r2() * 1.5 * u;
      }
    },
    draw(ctx: Ctx, f) {
      const { t } = f;
      ctx.drawImage(sky, 0, 0);
      for (const s of stars) {
        ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * Math.abs(Math.sin(t + s.p))})`;
        ctx.fillRect(s.x * W, s.y * H, u * 0.3, u * 0.3);
      }
      const au = f.audio;
      const pulse = 1 + f.energy * 0.06 + au.level * 0.05;
      // Neon signs flicker on the beat (smooth noise, small amplitude; none with reduced motion).
      const flick =
        f.motion >= 1
          ? 1 - 0.2 * Math.max(0, f.energy - 0.35) * Math.abs(noise1(t * 13, 4))
          : 1;
      const sunX = W / 2;
      const sunR = 17 * u * pulse;
      const sunY = hz - sunR * 0.55;

      ctx.globalCompositeOperation = 'lighter';
      glow(
        ctx,
        sunX,
        sunY,
        sunR * 2.4,
        '255,60,150',
        0.4 + f.energy * 0.12 + au.bass * 0.18,
        0.25
      );
      ctx.globalCompositeOperation = 'source-over';
      // Striped sun.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, hz);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, 6.2832);
      ctx.clip();
      ctx.fillStyle = linear(ctx, 0, sunY - sunR, 0, sunY + sunR, [
        [0, '#ffe66d'],
        [0.5, '#ff7a59'],
        [1, '#ff2d95'],
      ]);
      ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);
      ctx.fillStyle = '#3a0a66';
      for (let i = 0; i < 7; i++) {
        const y =
          sunY + sunR * 0.05 + i * sunR * 0.15 + wrap(t * 0.2, 1) * sunR * 0.15;
        ctx.fillRect(sunX - sunR, y, sunR * 2, sunR * (0.01 + i * 0.012));
      }
      ctx.restore();

      // Skyline.
      for (let bi = 0; bi < buildings.length; bi++) {
        const b = buildings[bi];
        ctx.fillStyle = '#12052b';
        ctx.fillRect(b.x, hz - b.h, b.w, b.h);
        ctx.fillStyle = `rgba(34,211,238,${Math.min(1, (0.35 + 0.45 * f.energy * (bi % 3 === 0 ? 1 : 0.5)) * flick)})`;
        ctx.fillRect(b.x, hz - b.h, b.w, Math.max(1, u * 0.18));
        const cols = Math.max(1, Math.floor(b.w / (1.6 * u)));
        for (let i = 0; i < b.win.length; i++) {
          const on =
            (b.win[i] > 0.55 && Math.sin(t * 0.5 + i + b.x) > -0.7) ||
            (f.motion >= 1 && f.energy > 0.4 && (f.beat + i + bi) % 7 === 0);
          if (!on) continue;
          ctx.fillStyle =
            b.win[i] > 0.85 ? 'rgba(255,45,149,0.8)' : 'rgba(255,220,130,0.75)';
          const cx = b.x + ((i % cols) + 0.3) * (b.w / cols);
          const cy = hz - b.h + (Math.floor(i / cols) + 0.8) * 2.4 * u;
          if (cy < hz - u) ctx.fillRect(cx, cy, 0.7 * u, 1 * u);
        }
      }

      // Perspective grid.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, hz, W, H - hz);
      ctx.clip();
      const grid = Math.min(1, (0.45 + f.energy * 0.4 + au.bass * 0.2) * flick);
      ctx.lineWidth = Math.max(1, u * 0.22);
      ctx.strokeStyle = `rgba(255,45,149,${grid})`;
      ctx.shadowColor = 'rgba(255,45,149,0.9)';
      ctx.shadowBlur = u * 1.5;
      const vp = W / 2;
      for (let i = -24; i <= 24; i++) {
        ctx.beginPath();
        ctx.moveTo(vp + i * u * 1.2, hz);
        ctx.lineTo(vp + i * u * 12, H);
        ctx.stroke();
      }
      const scroll = wrap(t * 0.35, 1);
      for (let i = 0; i < 14; i++) {
        const k = (i + scroll) / 14;
        const y = hz + (H - hz) * k * k;
        ctx.strokeStyle = `rgba(34,211,238,${grid * (0.35 + k * 0.65)})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.restore();
      // Horizon line glow.
      ctx.fillStyle = 'rgba(255,100,200,0.8)';
      ctx.fillRect(0, hz - u * 0.12, W, u * 0.24);
    },
  };
};
