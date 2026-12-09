/*
 * Web Audio ambience mixer. Everything is synthesized (see synth.ts); no audio
 * assets. The AudioContext is only created from `unlock()`, which must be
 * called inside a user gesture (click / key press).
 */
import { createRng, pick } from '../shared/seed';
import {
  synthBrown,
  synthCafe,
  synthCrickets,
  synthFire,
  synthPink,
  synthRain,
  synthVinyl,
  synthWaves,
  type Loop,
} from './synth';

interface Layer {
  /** Layer output (carries the user volume). */
  out: GainNode;
  stop: () => void;
}

type ThunderHandler = (strength: number) => void;

/** Slider (0..1) -> gain, perceptual curve. */
const curve = (v: number) => v * v * 1.1;

/** Sounds backed by a synthesized loop buffer. */
const LOOPS: Record<string, { key: string; make: (ctx: BaseAudioContext) => Loop }> = {
  rain: { key: 'rain', make: synthRain },
  fire: { key: 'fire', make: synthFire },
  waves: { key: 'waves', make: synthWaves },
  crickets: { key: 'crickets', make: synthCrickets },
  vinyl: { key: 'vinyl', make: synthVinyl },
  cafe: { key: 'cafe', make: synthCafe },
  wind: { key: 'pink', make: (c) => synthPink(c) },
  thunder: { key: 'brown', make: (c) => synthBrown(c, 8) },
};

/** Per-sound loudness balance. */
const TRIM: Record<string, number> = {
  rain: 0.8,
  thunder: 1,
  fire: 0.9,
  waves: 0.85,
  wind: 0.7,
  birds: 0.45,
  crickets: 0.35,
  vinyl: 0.55,
  cafe: 0.9,
};

export class SfxEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private layers = new Map<string, Layer>();
  private stopping = new Map<string, number>();
  private volumes: Record<string, number> = {};
  private loops = new Map<string, Loop>();
  private preparing = new Set<string>();
  private muted = false;
  private disposed = false;
  private onThunder?: ThunderHandler;
  private onState?: (running: boolean) => void;

  constructor(opts: { onThunder?: ThunderHandler; onState?: (running: boolean) => void } = {}) {
    this.onThunder = opts.onThunder;
    this.onState = opts.onState;
  }

  get running() {
    return this.ctx?.state === 'running';
  }

  /** Creates / resumes the context. Call from a user gesture. */
  async unlock(): Promise<boolean> {
    if (this.disposed) return false;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return false;
      const ctx = new Ctor({ latencyHint: 'playback' });
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.9;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      master.connect(comp);
      comp.connect(ctx.destination);
      ctx.onstatechange = () => {
        this.onState?.(ctx.state === 'running');
        if (ctx.state === 'running') this.syncAll();
      };
      this.ctx = ctx;
      this.master = master;
    }
    try {
      if (this.ctx.state !== 'running') await this.ctx.resume();
    } catch {
      return false;
    }
    this.onState?.(this.ctx.state === 'running');
    this.syncAll();
    return this.ctx.state === 'running';
  }

  setVolumes(volumes: Record<string, number>) {
    this.volumes = { ...volumes };
    this.syncAll();
  }

  setVolume(id: string, volume: number) {
    this.volumes[id] = volume;
    this.sync(id);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.08);
    }
  }

  private syncAll() {
    for (const id of new Set([...Object.keys(this.volumes), ...this.layers.keys()])) this.sync(id);
  }

  private sync(id: string) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.disposed) return;
    const vol = Math.max(0, Math.min(1, this.volumes[id] ?? 0));
    const trim = TRIM[id] ?? 0.8;
    let layer = this.layers.get(id);

    // Synthesising a loop takes 50-300 ms: do it after the slider has painted.
    const maker = LOOPS[id];
    if (vol > 0.001 && maker && !this.loops.has(maker.key)) {
      if (!this.preparing.has(id)) {
        this.preparing.add(id);
        window.setTimeout(() => {
          this.preparing.delete(id);
          if (this.disposed || !this.ctx) return;
          this.loops.set(maker.key, maker.make(this.ctx));
          this.sync(id);
        }, 40);
      }
      return;
    }

    if (vol <= 0.001) {
      if (layer && !this.stopping.has(id)) {
        layer.out.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
        const l = layer;
        this.stopping.set(
          id,
          window.setTimeout(() => {
            l.stop();
            if (this.layers.get(id) === l) this.layers.delete(id);
            this.stopping.delete(id);
          }, 700)
        );
      }
      return;
    }
    const pending = this.stopping.get(id);
    if (pending !== undefined) {
      clearTimeout(pending);
      this.stopping.delete(id);
    }
    if (!layer) {
      const built = this.build(id, ctx);
      if (!built) return;
      built.out.gain.value = 0;
      this.layers.set(id, built);
      layer = built;
    }
    layer.out.gain.setTargetAtTime(curve(vol) * trim, ctx.currentTime, 0.1);
  }

  private loop(id: string, make: (ctx: BaseAudioContext) => Loop, ctx: AudioContext) {
    let l = this.loops.get(id);
    if (!l) {
      l = make(ctx);
      this.loops.set(id, l);
    }
    return l;
  }

  private source(ctx: AudioContext, loop: Loop, rate = 1) {
    const src = ctx.createBufferSource();
    src.buffer = loop.buffer;
    src.loop = true;
    src.loopStart = 0;
    src.loopEnd = loop.loopEnd;
    src.playbackRate.value = rate;
    return src;
  }

  private build(id: string, ctx: AudioContext): Layer | null {
    const out = ctx.createGain();
    out.connect(this.master!);
    const nodes: AudioScheduledSourceNode[] = [];
    const timers: number[] = [];
    const extra: AudioNode[] = [out];
    const finish = (): Layer => ({
      out,
      stop: () => {
        timers.forEach((t) => clearTimeout(t));
        nodes.forEach((n) => {
          try {
            n.stop();
          } catch {
            /* already stopped */
          }
        });
        extra.forEach((n) => n.disconnect());
      },
    });
    const lfo = (freq: number, depth: number, target: AudioParam) => {
      const o = ctx.createOscillator();
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = depth;
      o.connect(g);
      g.connect(target);
      o.start();
      nodes.push(o);
      extra.push(g);
    };
    const rng = createRng(Math.floor(Math.random() * 1e9));

    switch (id) {
      case 'rain': {
        const src = this.source(ctx, this.loop('rain', synthRain, ctx));
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 350;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 9500;
        const mod = ctx.createGain();
        lfo(0.043, 0.12, mod.gain);
        mod.gain.value = 0.9;
        src.connect(hp).connect(lp).connect(mod).connect(out);
        src.start(0, rng() * 5);
        nodes.push(src);
        extra.push(hp, lp, mod);
        break;
      }
      case 'fire': {
        const src = this.source(ctx, this.loop('fire', synthFire, ctx));
        src.start(0, rng() * 5);
        nodes.push(src);
        src.connect(out);
        break;
      }
      case 'waves': {
        const src = this.source(ctx, this.loop('waves', synthWaves, ctx));
        src.start(0, rng() * 10);
        nodes.push(src);
        src.connect(out);
        break;
      }
      case 'crickets': {
        const src = this.source(ctx, this.loop('crickets', synthCrickets, ctx));
        src.start(0, rng() * 5);
        nodes.push(src);
        src.connect(out);
        break;
      }
      case 'vinyl': {
        const src = this.source(ctx, this.loop('vinyl', synthVinyl, ctx));
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 7500;
        src.start(0, 0);
        nodes.push(src);
        src.connect(lp).connect(out);
        extra.push(lp);
        break;
      }
      case 'cafe': {
        const src = this.source(ctx, this.loop('cafe', synthCafe, ctx));
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3800;
        src.start(0, rng() * 5);
        nodes.push(src);
        src.connect(lp).connect(out);
        extra.push(lp);
        break;
      }
      case 'wind': {
        const src = this.source(ctx, this.loop('pink', synthPink, ctx));
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 520;
        bp.Q.value = 0.8;
        lfo(0.083, 260, bp.frequency);
        lfo(0.171, 120, bp.frequency);
        const gust = ctx.createGain();
        gust.gain.value = 0.7;
        lfo(0.061, 0.45, gust.gain);
        src.connect(bp).connect(gust).connect(out);
        src.start(0, rng() * 5);
        nodes.push(src);
        extra.push(bp, gust);
        break;
      }
      case 'birds': {
        const pan = ctx.createStereoPanner();
        pan.connect(out);
        extra.push(pan);
        const song = () => {
          if (ctx.state !== 'running') return;
          const p = ctx.createStereoPanner();
          p.pan.value = rng() * 1.6 - 0.8;
          p.connect(out);
          const kind = pick(rng, ['tweet', 'trill', 'whistle', 'warble'] as const);
          const base = 2300 + rng() * 2600;
          let t = ctx.currentTime + 0.05;
          const notes = kind === 'trill' ? 8 + Math.floor(rng() * 6) : 3 + Math.floor(rng() * 4);
          for (let i = 0; i < notes; i++) {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'sine';
            let dur = 0.09 + rng() * 0.07;
            let f0 = base;
            let f1 = base * 1.25;
            if (kind === 'tweet') {
              f0 = base;
              f1 = base * (1.3 + rng() * 0.2);
            } else if (kind === 'trill') {
              dur = 0.04;
              f0 = base * (i % 2 ? 1 : 1.12);
              f1 = f0 * 0.97;
            } else if (kind === 'whistle') {
              dur = 0.22 + rng() * 0.12;
              f0 = base * 1.4 - i * 160;
              f1 = f0 * 0.8;
            } else {
              dur = 0.05 + rng() * 0.05;
              f0 = base * (0.8 + rng() * 0.6);
              f1 = base * (0.8 + rng() * 0.6);
            }
            o.frequency.setValueAtTime(f0, t);
            o.frequency.exponentialRampToValueAtTime(Math.max(200, f1), t + dur);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(0.35, t + dur * 0.2);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g).connect(p);
            o.start(t);
            o.stop(t + dur + 0.02);
            t += dur + (kind === 'trill' ? 0.02 : 0.05 + rng() * 0.08);
          }
          window.setTimeout(() => p.disconnect(), (t - ctx.currentTime + 0.5) * 1000);
        };
        const loop = () => {
          song();
          timers.push(window.setTimeout(loop, 1500 + rng() * 6500));
        };
        timers.push(window.setTimeout(loop, 400));
        break;
      }
      case 'thunder': {
        const brown = this.loop('brown', (c) => synthBrown(c, 8), ctx);
        const rumble = () => {
          if (ctx.state !== 'running') return;
          const strength = 0.5 + rng() * 0.5;
          const dur = 3.5 + rng() * 4;
          const t0 = ctx.currentTime + 0.05;
          const src = this.source(ctx, brown, 0.8 + rng() * 0.4);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(420 + rng() * 200, t0);
          lp.frequency.exponentialRampToValueAtTime(70, t0 + dur);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(strength * 1.6, t0 + 0.12 + rng() * 0.2);
          // A few secondary rolls.
          for (let i = 1; i <= 3; i++) {
            const at = t0 + (dur * i) / 4.5;
            g.gain.exponentialRampToValueAtTime(strength * (1.3 - i * 0.28) * (0.6 + rng() * 0.5), at);
            g.gain.exponentialRampToValueAtTime(strength * (0.55 - i * 0.1), at + dur / 12);
          }
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          src.connect(lp).connect(g).connect(out);
          src.start(t0, rng() * 4);
          src.stop(t0 + dur + 0.1);
          nodes.push(src);
          src.onended = () => {
            lp.disconnect();
            g.disconnect();
          };
          this.onThunder?.(strength);
        };
        const loop = () => {
          rumble();
          timers.push(window.setTimeout(loop, 9000 + rng() * 18000));
        };
        timers.push(window.setTimeout(loop, 1200 + rng() * 4000));
        break;
      }
      default:
        out.disconnect();
        return null;
    }
    return finish();
  }

  async dispose() {
    this.disposed = true;
    this.stopping.forEach((t) => clearTimeout(t));
    this.stopping.clear();
    this.layers.forEach((l) => l.stop());
    this.layers.clear();
    this.loops.clear();
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    if (ctx) {
      ctx.onstatechange = null;
      try {
        await ctx.close();
      } catch {
        /* already closed */
      }
    }
  }
}
