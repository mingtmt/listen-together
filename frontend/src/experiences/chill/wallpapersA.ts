import { createRng } from '../shared/seed';
import {
  glow,
  linear,
  noise1,
  offscreen,
  roundRect,
  wrap,
  type Ctx,
  type WallpaperFactory,
} from './draw';

/* ------------------------------------------------------------------ */
/* 1. Rainy window at night                                            */
/* ------------------------------------------------------------------ */

interface Drop {
  x: number;
  y: number;
  r: number;
  v: number;
  wait: number;
  left: number;
  trailY: number;
  trailA: number;
}

export const rainWindow: WallpaperFactory = (seed) => {
  const rng = createRng(seed);
  let W = 1;
  let H = 1;
  let u = 1;
  let bg: HTMLCanvasElement = offscreen(1, 1)[0];
  const COLORS = [
    '255,179,71',
    '255,122,89',
    '110,201,255',
    '255,209,102',
    '255,79,154',
    '170,140,255',
  ];
  const bokeh = Array.from({ length: 52 }, () => ({
    x: rng(),
    y: 0.38 + rng() * 0.55,
    r: 1.1 + rng() ** 2 * 4.2,
    c: COLORS[Math.floor(rng() * COLORS.length)],
    ph: rng() * 6.28,
    sp: 0.4 + rng() * 1.2,
    a: 0.18 + rng() * 0.3,
  }));
  const streaks = Array.from({ length: 90 }, () => ({
    x: rng(),
    y: rng(),
    l: 6 + rng() * 14,
    v: 55 + rng() * 80,
    a: 0.05 + rng() * 0.16,
  }));
  let drops: Drop[] = [];

  const newDrop = (): Drop => {
    const big = rng() > 0.82;
    return {
      x: rng() * W,
      y: rng() * H,
      r: (big ? 1.5 + rng() * 1.2 : 0.55 + rng() * 0.8) * u,
      v: (18 + rng() * 40) * u,
      wait: rng() * 6,
      left: 0,
      trailY: 0,
      trailA: 0,
    };
  };

  return {
    resize(w, h) {
      W = w;
      H = h;
      u = Math.min(w, h * 1.6) / 100;
      const [c, g] = offscreen(w, h);
      bg = c;
      g.fillStyle = linear(g, 0, 0, 0, h, [
        [0, '#070b18'],
        [0.5, '#121c33'],
        [1, '#26324d'],
      ]);
      g.fillRect(0, 0, w, h);
      // Distant skyline silhouette.
      const r2 = createRng(seed + 5);
      let x = -10;
      while (x < w) {
        const bw = (3 + r2() * 7) * u;
        const bh = (6 + r2() ** 2 * 26) * u;
        g.fillStyle = `rgba(8,12,24,${0.55 + r2() * 0.3})`;
        g.fillRect(x, h * 0.78 - bh, bw, bh + h * 0.3);
        // lit windows
        g.fillStyle = 'rgba(255,200,120,0.55)';
        for (let i = 0; i < bh / (2.2 * u); i++) {
          if (r2() > 0.72)
            g.fillRect(
              x + r2() * (bw - u),
              h * 0.78 - bh + i * 2.2 * u,
              0.6 * u,
              0.9 * u
            );
        }
        x += bw + r2() * 2 * u;
      }
      // Street haze.
      g.fillStyle = linear(g, 0, h * 0.6, 0, h, [
        [0, 'rgba(255,170,90,0)'],
        [1, 'rgba(255,150,80,0.22)'],
      ]);
      g.fillRect(0, h * 0.6, w, h * 0.4);
      drops = Array.from({ length: Math.round((w * h) / 9000) + 18 }, newDrop);
    },
    draw(ctx: Ctx, f) {
      const { t, dt } = f;
      const au = f.audio;
      ctx.drawImage(bg, 0, 0);

      // Bokeh city lights: brighter with the loudness, swelling with the bass.
      ctx.globalCompositeOperation = 'lighter';
      for (const b of bokeh) {
        const tw =
          (0.7 + 0.3 * Math.sin(t * b.sp + b.ph)) * (1 + au.level * 0.7);
        const r = b.r * u * (1 + f.energy * 0.12 + au.bass * 0.12);
        const x = b.x * W;
        const y = b.y * H;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${b.c},${b.a * 0.55 * tw})`);
        g.addColorStop(0.75, `rgba(${b.c},${b.a * 0.8 * tw})`);
        g.addColorStop(0.92, `rgba(${b.c},${b.a * 0.95 * tw})`);
        g.addColorStop(1, `rgba(${b.c},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // Rain falling outside: heavier and faster when the music is loud.
      ctx.lineWidth = Math.max(1, u * 0.12);
      const rainK = 1 + au.level * 0.9;
      for (const s of streaks) {
        s.y += (s.v * u * dt * rainK) / H;
        if (s.y > 1.05) {
          s.y = -0.05;
          s.x = rng();
        }
        const x = s.x * W + s.y * W * 0.04;
        const y = s.y * H;
        ctx.strokeStyle = `rgba(180,210,255,${Math.min(0.5, s.a * (1 + au.level * 1.3))})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - s.l * u * 0.08, y - s.l * u);
        ctx.stroke();
      }

      // Glass drops.
      for (const d of drops) {
        if (d.left > 0) {
          const step = d.v * dt * (1 + au.level * 0.5);
          d.y += step;
          d.x += Math.sin(d.y * 0.05) * 0.15;
          d.left -= step;
          d.trailA = 0.16;
          if (d.left <= 0) d.wait = 1 + rng() * 9;
        } else {
          d.wait -= dt;
          d.trailA = Math.max(0, d.trailA - dt * 0.05);
          if (d.wait <= 0) {
            d.left = (4 + rng() * 22) * u;
            d.trailY = d.y;
          }
        }
        if (d.y > H + 20) {
          Object.assign(d, newDrop(), { y: -10 });
        }
        if (d.trailA > 0.01 && d.trailY < d.y) {
          ctx.strokeStyle = `rgba(200,225,255,${d.trailA})`;
          ctx.lineWidth = d.r * 0.55;
          ctx.beginPath();
          ctx.moveTo(d.x, d.trailY);
          ctx.lineTo(d.x, d.y);
          ctx.stroke();
        }
        const g = ctx.createRadialGradient(
          d.x - d.r * 0.3,
          d.y - d.r * 0.4,
          0,
          d.x,
          d.y,
          d.r * 1.2
        );
        g.addColorStop(0, 'rgba(255,255,255,0.55)');
        g.addColorStop(0.35, 'rgba(190,215,255,0.16)');
        g.addColorStop(1, 'rgba(10,20,40,0.35)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r * 0.82, d.r * 1.1, 0, 0, 6.2832);
        ctx.fill();
      }

      // Window frame + sheen.
      const fw = 2.0 * u;
      ctx.fillStyle = 'rgba(6,8,14,0.92)';
      ctx.fillRect(0, 0, W, fw);
      ctx.fillRect(0, H - fw * 2.4, W, fw * 2.4);
      ctx.fillRect(0, 0, fw, H);
      ctx.fillRect(W - fw, 0, fw, H);
      ctx.fillRect(W * 0.5 - fw * 0.3, 0, fw * 0.6, H);
      ctx.fillRect(0, H * 0.52 - fw * 0.28, W, fw * 0.56);
      ctx.fillStyle = linear(ctx, 0, 0, W, H, [
        [0, 'rgba(255,255,255,0.07)'],
        [0.35, 'rgba(255,255,255,0)'],
        [1, 'rgba(255,255,255,0.03)'],
      ]);
      ctx.fillRect(0, 0, W, H);
    },
  };
};

/* ------------------------------------------------------------------ */
/* 2. Lofi room                                                        */
/* ------------------------------------------------------------------ */

export const lofiRoom: WallpaperFactory = (seed) => {
  const rng = createRng(seed);
  let W = 1;
  let H = 1;
  // Design space is 160 x 90 units, scaled to cover; x centered.
  let s = 1;
  let ox = 0;
  let vx0 = 0;
  let vx1 = 160;
  const stars = Array.from({ length: 46 }, () => ({
    x: 52 + rng() * 56,
    y: 8 + rng() * 34,
    p: rng() * 6.28,
    sp: 0.5 + rng() * 2,
  }));
  const books = (() => {
    const out: { x: number; y: number; w: number; h: number; c: string }[] = [];
    const pal = [
      '#c2410c',
      '#7c3aed',
      '#0f766e',
      '#be123c',
      '#ca8a04',
      '#1d4ed8',
      '#a16207',
      '#9d174d',
    ];
    for (let row = 0; row < 3; row++) {
      let x = 10;
      while (x < 35) {
        const w = 1.6 + rng() * 1.8;
        const h = 6 + rng() * 5;
        out.push({
          x,
          y: 25 + row * 14 + (11 - h),
          w,
          h,
          c: pal[Math.floor(rng() * pal.length)],
        });
        x += w + 0.2;
      }
    }
    return out;
  })();
  const puffs: { x: number; y: number; a: number; ph: number }[] = [];
  let puffClock = 0;

  return {
    resize(w, h) {
      W = w;
      H = h;
      s = Math.max(w / 190, h / 90);
      ox = (w - 160 * s) / 2;
      vx0 = -ox / s;
      vx1 = 160 + ox / s;
    },
    draw(ctx: Ctx, f) {
      const { t, dt } = f;
      ctx.save();
      ctx.translate(ox, (H - 90 * s) / 2);
      ctx.scale(s, s);
      const top = -(H - 90 * s) / 2 / s - 2;
      const bot = 92 + (H - 90 * s) / 2 / s;
      const flick = 1 + noise1(t * 7, 3) * 0.05;
      const pulse = f.energy * 0.12 + f.audio.bass * 0.1;

      // Wall.
      ctx.fillStyle = linear(ctx, 0, top, 0, 64, [
        [0, '#1b1233'],
        [1, '#3a2358'],
      ]);
      ctx.fillRect(vx0, top, vx1 - vx0, 64 - top);

      // String lights.
      ctx.strokeStyle = 'rgba(20,12,30,0.8)';
      ctx.lineWidth = 0.25;
      ctx.beginPath();
      for (let x = vx0; x <= vx1; x += 4) {
        const y = 5 + Math.sin(x * 0.12) * 1.6 + (x % 40) * 0.0;
        if (x === vx0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Window.
      ctx.save();
      roundRect(ctx, 52, 6, 56, 40, 1);
      ctx.clip();
      ctx.fillStyle = linear(ctx, 0, 6, 0, 46, [
        [0, '#070a24'],
        [0.6, '#1a1f52'],
        [1, '#3b2f6b'],
      ]);
      ctx.fillRect(52, 6, 56, 40);
      for (const st of stars) {
        const a = 0.35 + 0.65 * Math.abs(Math.sin(t * st.sp + st.p));
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.fillRect(st.x, st.y, 0.35, 0.35);
      }
      glow(ctx, 92, 17, 14, '255,240,200', 0.5);
      ctx.fillStyle = '#fff4d6';
      ctx.beginPath();
      ctx.arc(92, 17, 3.4, 0, 6.2832);
      ctx.fill();
      ctx.fillStyle = 'rgba(180,170,220,0.12)';
      for (let i = 0; i < 3; i++) {
        const cx = wrap(t * (1.2 + i * 0.5) + i * 40, 80) + 40;
        ctx.beginPath();
        ctx.ellipse(cx, 14 + i * 7, 9, 1.8, 0, 0, 6.2832);
        ctx.fill();
      }
      // skyline
      for (let i = 0; i < 18; i++) {
        const bx = 52 + i * 3.3;
        const bh = 4 + ((i * 7) % 9);
        ctx.fillStyle = '#0c0a22';
        ctx.fillRect(bx, 46 - bh, 3.2, bh);
        if ((i * 5 + Math.floor(t * 0.3)) % 4 === 0) {
          ctx.fillStyle = 'rgba(255,200,110,0.8)';
          ctx.fillRect(bx + 1, 46 - bh + 1.5, 0.7, 0.8);
        }
      }
      ctx.restore();
      ctx.strokeStyle = '#120a1f';
      ctx.lineWidth = 1.5;
      roundRect(ctx, 52, 6, 56, 40, 1);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(80, 6);
      ctx.lineTo(80, 46);
      ctx.moveTo(52, 26);
      ctx.lineTo(108, 26);
      ctx.stroke();
      ctx.fillStyle = '#2a1a3d';
      ctx.fillRect(49, 46, 62, 2.4);
      // curtains
      const sway = Math.sin(t * 0.6) * 0.5;
      ctx.fillStyle = 'rgba(122,60,110,0.85)';
      for (const side of [-1, 1]) {
        const x0 = side < 0 ? 52 : 108;
        ctx.beginPath();
        ctx.moveTo(x0, 5);
        ctx.lineTo(x0 + side * -1 * -9, 5);
        ctx.quadraticCurveTo(
          x0 + side * 4 + sway,
          25,
          x0 + side * 7 + sway,
          47
        );
        ctx.lineTo(x0 - side * 1, 47);
        ctx.closePath();
        ctx.fill();
      }

      // Bookshelf.
      ctx.fillStyle = '#24152f';
      ctx.fillRect(8, 22, 29, 42);
      for (const b of books) {
        ctx.fillStyle = b.c;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(b.x, b.y, b.w * 0.25, b.h);
      }
      ctx.fillStyle = '#3a2350';
      for (let r = 0; r < 4; r++) ctx.fillRect(8, 22 + r * 14, 29, 1);
      // plant on shelf
      const lean = Math.sin(t * 0.9) * 0.6;
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(12, 17, 5, 4);
      ctx.strokeStyle = '#2f9e6a';
      ctx.lineWidth = 1.1;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(14.5, 17);
        ctx.quadraticCurveTo(
          14.5 + i * 2 + lean,
          12,
          14.5 + i * 3.5 + lean * 1.5,
          9 + Math.abs(i)
        );
        ctx.stroke();
      }

      // Poster.
      ctx.fillStyle = '#e9d5ff';
      ctx.fillRect(122, 14, 20, 26);
      ctx.fillStyle = linear(ctx, 0, 16, 0, 38, [
        [0, '#f9a8d4'],
        [1, '#6d28d9'],
      ]);
      ctx.fillRect(123.5, 15.5, 17, 23);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(132, 27, 5, 0, 6.2832);
      ctx.fill();

      // Desk.
      ctx.fillStyle = linear(ctx, 0, 64, 0, 70, [
        [0, '#7c4a2a'],
        [1, '#4a2a18'],
      ]);
      ctx.fillRect(vx0, 64, vx1 - vx0, 6);
      ctx.fillStyle = '#2b180f';
      ctx.fillRect(vx0, 70, vx1 - vx0, bot - 70);

      // Warm lamp light on the wall/desk.
      ctx.globalCompositeOperation = 'lighter';
      const cone = ctx.createRadialGradient(48, 42, 1, 56, 58, 40);
      cone.addColorStop(0, `rgba(255,200,110,${(0.42 + pulse) * flick})`);
      cone.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(46, 40);
      ctx.lineTo(8, 64);
      ctx.lineTo(90, 64);
      ctx.lineTo(54, 40);
      ctx.closePath();
      ctx.fill();
      glow(ctx, 50, 41, 14, '255,210,130', (0.55 + pulse) * flick);
      ctx.globalCompositeOperation = 'source-over';

      // Lamp.
      ctx.strokeStyle = '#1b1024';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(38, 64);
      ctx.lineTo(41, 52);
      ctx.lineTo(48, 41);
      ctx.stroke();
      ctx.fillStyle = '#1b1024';
      ctx.beginPath();
      ctx.ellipse(38, 64, 4, 1, 0, 0, 6.2832);
      ctx.fill();
      ctx.fillStyle = '#e8c07a';
      ctx.beginPath();
      ctx.moveTo(44, 39);
      ctx.lineTo(55, 41);
      ctx.lineTo(53, 45);
      ctx.lineTo(46, 43.5);
      ctx.closePath();
      ctx.fill();

      // Laptop.
      ctx.fillStyle = '#16121f';
      roundRect(ctx, 66, 47, 30, 17, 1);
      ctx.fill();
      ctx.fillStyle = '#0b1230';
      ctx.fillRect(67.5, 48.5, 27, 13.5);
      const live = f.audio.level > 0.02;
      for (let i = 0; i < 12; i++) {
        const base = 0.25 + 0.5 * Math.abs(noise1(t * 1.4 + i * 1.7, i));
        // The laptop screen shows the real spectrum when audio is live.
        const hgt = live
          ? (0.1 + 0.9 * f.audio.bins[i + 2]) * 11
          : (base + (f.energy * 0.5 * ((i * 37) % 5)) / 5) * 11;
        ctx.fillStyle = `hsl(${190 + i * 9},80%,62%)`;
        ctx.fillRect(68.8 + i * 2.1, 61.5 - hgt, 1.4, hgt);
      }
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, 81, 55, 30, '100,160,255', 0.12 + pulse * 0.3);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#2a2336';
      ctx.fillRect(62, 64, 38, 1.4);

      // Mug + steam.
      ctx.fillStyle = '#f4efe6';
      roundRect(ctx, 106, 58, 7, 6.5, 1);
      ctx.fill();
      ctx.strokeStyle = '#f4efe6';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(113.4, 61, 2, -1.2, 1.2);
      ctx.stroke();
      ctx.fillStyle = '#5a2e14';
      ctx.fillRect(107, 58.4, 5, 0.8);
      puffClock += dt;
      if (puffClock > 0.28) {
        puffClock = 0;
        puffs.push({
          x: 109.5 + (rng() - 0.5) * 2,
          y: 57,
          a: 0.5,
          ph: rng() * 6,
        });
      }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.y -= dt * 4.5;
        p.a -= dt * 0.17;
        if (p.a <= 0) {
          puffs.splice(i, 1);
          continue;
        }
        const x = p.x + Math.sin(t * 1.6 + p.ph + p.y * 0.4) * 1.6;
        const g = ctx.createRadialGradient(x, p.y, 0, x, p.y, 3);
        g.addColorStop(0, `rgba(255,255,255,${p.a * 0.5})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, p.y, 3, 0, 6.2832);
        ctx.fill();
      }

      // Sleeping cat.
      const breathe = 1 + Math.sin(t * 1.8) * 0.03;
      ctx.save();
      ctx.translate(132, 64);
      ctx.scale(1, breathe);
      ctx.fillStyle = '#17121f';
      ctx.beginPath();
      ctx.ellipse(0, -3.4, 8, 4, 0, 0, 6.2832);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-6, -3, 3, 0, 6.2832);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8, -5.2);
      ctx.lineTo(-7.2, -8);
      ctx.lineTo(-5.6, -5.6);
      ctx.moveTo(-5, -5.6);
      ctx.lineTo(-3.6, -7.8);
      ctx.lineTo(-3, -4.8);
      ctx.fill();
      ctx.strokeStyle = '#17121f';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(7, -2);
      ctx.quadraticCurveTo(
        12 + Math.sin(t * 0.9) * 1.2,
        0,
        10,
        -5 + Math.sin(t * 0.9)
      );
      ctx.stroke();
      ctx.restore();

      // Soft vignette.
      ctx.restore();
      const vg = ctx.createRadialGradient(
        W / 2,
        H / 2,
        Math.min(W, H) * 0.35,
        W / 2,
        H / 2,
        Math.max(W, H) * 0.75
      );
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(8,4,20,0.55)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    },
  };
};

/* ------------------------------------------------------------------ */
/* 3. Aurora + shooting stars                                          */
/* ------------------------------------------------------------------ */

export const aurora: WallpaperFactory = (seed) => {
  const rng = createRng(seed);
  let W = 1;
  let H = 1;
  let u = 1;
  let sky: HTMLCanvasElement = offscreen(1, 1)[0];
  let land: HTMLCanvasElement = offscreen(1, 1)[0];
  let au: HTMLCanvasElement = offscreen(1, 1)[0];
  let auCtx: Ctx = offscreen(1, 1)[1];
  const stars = Array.from({ length: 260 }, () => ({
    x: rng(),
    y: rng() ** 1.4 * 0.8,
    r: 0.4 + rng() ** 3 * 1.4,
    p: rng() * 6.28,
    sp: 0.6 + rng() * 2.5,
  }));
  const shooters: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    max: number;
  }[] = [];
  let nextShot = 2;
  let auT = 5; // aurora clock: runs faster with the mid frequencies
  const ribbons = [
    {
      c: [60, 255, 170],
      base: 0.34,
      amp: 0.07,
      k: 3.1,
      sp: 0.18,
      h: 0.34,
      ph: 0,
    },
    {
      c: [90, 200, 255],
      base: 0.38,
      amp: 0.06,
      k: 4.3,
      sp: -0.13,
      h: 0.28,
      ph: 2,
    },
    {
      c: [190, 120, 255],
      base: 0.3,
      amp: 0.09,
      k: 2.2,
      sp: 0.1,
      h: 0.3,
      ph: 4,
    },
  ];

  return {
    resize(w, h) {
      W = w;
      H = h;
      u = Math.min(w, h * 1.6) / 100;
      [sky] = offscreen(w, h);
      const sg = sky.getContext('2d')!;
      sg.fillStyle = linear(sg, 0, 0, 0, h, [
        [0, '#01030c'],
        [0.6, '#08122a'],
        [1, '#12274a'],
      ]);
      sg.fillRect(0, 0, w, h);
      // Milky way band.
      sg.save();
      sg.translate(w * 0.6, h * 0.3);
      sg.rotate(-0.5);
      const mw = sg.createLinearGradient(0, -h * 0.18, 0, h * 0.18);
      mw.addColorStop(0, 'rgba(160,170,255,0)');
      mw.addColorStop(0.5, 'rgba(190,190,255,0.14)');
      mw.addColorStop(1, 'rgba(160,170,255,0)');
      sg.fillStyle = mw;
      sg.fillRect(-w, -h * 0.18, w * 2, h * 0.36);
      sg.restore();

      [land] = offscreen(w, h);
      const lg = land.getContext('2d')!;
      const r2 = createRng(seed + 9);
      const layer = (
        baseY: number,
        amp: number,
        col: string,
        rough: number
      ) => {
        lg.fillStyle = col;
        lg.beginPath();
        lg.moveTo(0, h);
        for (let x = 0; x <= w; x += 6) {
          const y =
            baseY +
            noise1(x / (w * rough), seed) * amp +
            noise1(x / (w * rough * 0.25), seed + 2) * amp * 0.3;
          lg.lineTo(x, y);
        }
        lg.lineTo(w, h);
        lg.fill();
      };
      layer(h * 0.72, h * 0.07, '#0a1a2c', 0.35);
      layer(h * 0.8, h * 0.05, '#050d17', 0.22);
      // Pines.
      lg.fillStyle = '#02070d';
      for (let x = 0; x < w; x += 7 * u * (0.6 + r2() * 0.9)) {
        const ph = (3 + r2() * 7) * u;
        const base = h * 0.86 + r2() * h * 0.02;
        lg.beginPath();
        lg.moveTo(x - ph * 0.22, base);
        lg.lineTo(x, base - ph);
        lg.lineTo(x + ph * 0.22, base);
        lg.fill();
      }
      lg.fillRect(0, h * 0.87, w, h * 0.13);

      [au, auCtx] = offscreen(Math.ceil(w / 4), Math.ceil(h / 4));
    },
    draw(ctx: Ctx, f) {
      const { t, dt } = f;
      auT += dt * (1 + f.audio.mid * 2.2);
      ctx.drawImage(sky, 0, 0);
      for (const s of stars) {
        const a =
          (0.25 + 0.75 * Math.abs(Math.sin(t * s.sp + s.p))) *
          (1 + f.audio.treble * 0.4);
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        const r = Math.max(1, s.r * u * 0.2);
        ctx.fillRect(s.x * W, s.y * H, r, r);
      }

      // Aurora curtains drawn small, then upscaled for a soft look.
      const aw = au.width;
      const ah = au.height;
      auCtx.clearRect(0, 0, aw, ah);
      auCtx.globalCompositeOperation = 'lighter';
      const boost = 1 + f.energy * 0.25 + f.audio.level * 0.45;
      for (const r of ribbons) {
        for (let x = 0; x < aw; x += 2) {
          const nx = x / aw;
          const wave =
            Math.sin(nx * r.k * 6.28 + auT * r.sp * 3 + r.ph) * 0.5 +
            noise1(nx * 6 + auT * 0.2, r.ph) * 0.5;
          const bottom = ah * (r.base + wave * r.amp + 0.25);
          const height =
            ah * r.h * (0.7 + 0.5 * Math.sin(nx * 9 + auT * 0.4 + r.ph));
          const g = auCtx.createLinearGradient(0, bottom - height, 0, bottom);
          const c = r.c;
          g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},0)`);
          g.addColorStop(0.65, `rgba(${c[0]},${c[1]},${c[2]},${0.28 * boost})`);
          g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
          auCtx.fillStyle = g;
          auCtx.fillRect(x, bottom - height, 2.2, height);
        }
      }
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(au, 0, 0, W, H);
      ctx.restore();

      // Shooting stars.
      nextShot -= dt;
      if (nextShot <= 0 && f.motion >= 1) {
        nextShot = 2.5 + rng() * 6;
        const ang = 0.35 + rng() * 0.4;
        const speed = (60 + rng() * 40) * u;
        shooters.push({
          x: (0.2 + rng() * 0.8) * W,
          y: rng() * H * 0.35,
          vx: -Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          life: 0,
          max: 0.9 + rng() * 0.6,
        });
      }
      for (let i = shooters.length - 1; i >= 0; i--) {
        const s = shooters[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.life > s.max) {
          shooters.splice(i, 1);
          continue;
        }
        const k = 1 - s.life / s.max;
        const tl = 14 * u;
        const nx = -s.vx / Math.hypot(s.vx, s.vy);
        const ny = -s.vy / Math.hypot(s.vx, s.vy);
        const g = ctx.createLinearGradient(
          s.x,
          s.y,
          s.x + nx * tl,
          s.y + ny * tl
        );
        g.addColorStop(0, `rgba(255,255,255,${k})`);
        g.addColorStop(1, 'rgba(160,200,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(1, u * 0.28);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + nx * tl, s.y + ny * tl);
        ctx.stroke();
      }

      ctx.drawImage(land, 0, 0);
    },
  };
};
