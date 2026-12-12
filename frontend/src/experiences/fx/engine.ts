import type { BeatSnapshot, SpectrumFrame } from '@/types';
import type { RGB } from '../shared/color';
import {
  clamp,
  createRng,
  hashString,
  mixSeed,
  pickWeighted,
  type Rng,
} from '../shared/seed';
import {
  BAR_SPAWNERS,
  BEAT_SPAWNERS,
  SPAWNER_BY_ID,
  spawnWord,
  titleWords,
  type ActiveFx,
  type Env,
  type Mods,
  type Spawner,
} from './effects';

export interface FxOptions {
  palette: RGB[];
  /** 0..1 (stage.fxIntensity). */
  intensity: number;
  reduced: boolean;
  lowPower: boolean;
}

interface Phrase {
  bar: number;
  words: string[];
}

/** Hard limits that keep the overlay photosensitivity-friendly. */
const MAX_FLASHES_PER_SEC = 3;
const MIN_FLASH_GAP_MS = 340;
const MAX_ACTIVE = 6;

/**
 * Effects fired by real audio events (independent of the beat grid). The
 * variant parameters inside an effect still come from a seeded RNG
 * (track + hit index), so two clients hearing the same hit pick the same look.
 */
const BASS_SET: readonly { id: string; weight: number; gapMs: number }[] = [
  { id: 'ring', weight: 3, gapMs: 380 },
  { id: 'zoom', weight: 2, gapMs: 1400 },
  { id: 'shake', weight: 1.6, gapMs: 1100 },
];
const TREBLE_SET: readonly { id: string; weight: number; gapMs: number }[] = [
  { id: 'chroma', weight: 2, gapMs: 900 },
  { id: 'glitch', weight: 1.4, gapMs: 2200 },
];
/** Minimum time between two audio-triggered effects of any kind. */
const MIN_HIT_GAP_MS = 320;

/**
 * Draws the effects on a 2D canvas, drives the layer's own transform
 * (`--fx-*` CSS variables) and backdrop filter. Effects are chosen on every
 * beat with an RNG seeded by (track, bar, beat) so that every client in a room
 * sees the same sequence.
 */
export class BeatFxEngine {
  private ctx: CanvasRenderingContext2D;
  private opts: FxOptions;
  private active: ActiveFx[] = [];
  private raf = 0;
  private lastFrame = 0;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private lastUsed = new Map<string, number>();
  private flashTimes: number[] = [];
  private trackId = '\0';
  private phrase: Phrase | null = null;
  private filterOn = false;
  private disposed = false;

  // audio-reactive state (fed by onAudio)
  private bassAvg = 0;
  private trebleAvg = 0;
  private bassHit = { at: -1e9, str: 0 };
  private trebleHit = { at: -1e9, str: 0 };
  private lastHitAny = -1e9;
  private hitIdx = 0;
  private lastHitFx = new Map<string, number>();
  private level = 0;
  private levelAvg = 0;
  private lastAudioAt = 0;
  private beatMs = 500;
  private breathOp = -1;
  private breathEl: HTMLElement | null;
  private ro: ResizeObserver;
  private root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private filterEl: HTMLElement;
  private getTrack: () => { id: string; title: string };

  constructor(
    root: HTMLElement,
    canvas: HTMLCanvasElement,
    filterEl: HTMLElement,
    getTrack: () => { id: string; title: string },
    opts: FxOptions,
    breathEl: HTMLElement | null = null
  ) {
    this.breathEl = breathEl;
    this.root = root;
    this.canvas = canvas;
    this.filterEl = filterEl;
    this.getTrack = getTrack;
    this.ctx = canvas.getContext('2d')!;
    this.opts = opts;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(root);
    this.resize();
  }

  setOptions(opts: Partial<FxOptions>) {
    this.opts = { ...this.opts, ...opts };
    if (this.opts.intensity <= 0.01 || (opts.reduced && this.opts.reduced))
      this.clear();
    if (opts.lowPower !== undefined) this.resize();
  }

  private resize() {
    const r = this.root.getBoundingClientRect();
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.dpr = Math.min(
      window.devicePixelRatio || 1,
      this.opts.lowPower ? 1 : 1.5
    );
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  /** Stops everything and resets the layer's own transform / filter. */
  clear() {
    this.active.length = 0;
    this.phrase = null;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.applyMods({ sx: 0, sy: 0, zoom: 1, hue: 0, sat: 1 });
  }

  /** Track change bookkeeping shared by the beat and audio paths. */
  private syncTrack() {
    const track = this.getTrack();
    if (track.id !== this.trackId) {
      this.trackId = track.id;
      this.lastUsed.clear();
      this.lastHitFx.clear();
      this.active.length = 0;
      this.phrase = null;
      this.hitIdx = 0;
    }
    return track;
  }

  dispose() {
    this.disposed = true;
    this.ro.disconnect();
    this.clear();
  }

  /* ---------------------------------------------------------------- beats */

  /** Call once per beat while playing. */
  onBeat(snap: BeatSnapshot) {
    if (
      this.disposed ||
      snap.beat < 0 ||
      this.opts.intensity <= 0.01 ||
      document.hidden
    )
      return;
    const { id, title } = this.syncTrack();
    const now = performance.now();
    const seed = hashString(id || 'none');
    const bar = Math.floor(snap.beat / 4);
    const idx = snap.beat % 4;
    const down = idx === 0;
    const rng = createRng(mixSeed(seed, bar, idx));
    const { intensity, reduced } = this.opts;
    // Real audio: the louder the music, the stronger the punch.
    const loud = snap.real ? 0.75 + 0.35 * this.level : 1;
    const amp = clamp(
      intensity * (down ? 1 : 0.72) * (0.8 + 0.2 * snap.energy) * loud
    );
    const beatMs = 60000 / Math.max(40, snap.bpm);
    this.beatMs = beatMs;
    const env = this.makeEnv(reduced ? amp * 0.5 : amp, beatMs, seed);

    // Bar-level decisions (persistent effects + kinetic phrase).
    if (down) {
      const rb = createRng(mixSeed(seed, bar, 77));
      const words = titleWords(title);
      this.phrase =
        words.length && intensity >= 0.2 && rb() < 0.3 + 0.4 * intensity
          ? { bar, words: this.pickWords(words, rb) }
          : null;
      const wanted =
        rb() < 0.35 + 0.45 * intensity
          ? 1 + (rb() < 0.3 * intensity ? 1 : 0)
          : 0;
      for (let i = 0; i < wanted; i++)
        this.spawn(BAR_SPAWNERS, env, rb, now, snap.beat, down);
    }

    // Kinetic typography: one word per beat while a phrase is running.
    if (this.phrase && this.phrase.bar === bar) {
      const word = this.phrase.words[idx];
      if (word)
        this.add([
          spawnWord(word, env, createRng(mixSeed(seed, bar, idx, 5)), now),
        ]);
    }

    // Beat-level punch.
    if (!(rng() < (down ? 1 : 0.28 + 0.4 * intensity))) return;
    const count = down && intensity > 0.6 && rng() < 0.55 ? 2 : 1;
    for (let i = 0; i < count; i++)
      this.spawn(BEAT_SPAWNERS, env, rng, now, snap.beat, down);
  }

  private pickWords(words: string[], rng: Rng): string[] {
    const start = Math.floor(rng() * Math.max(1, words.length - 1));
    const slice = words.slice(start, start + 4);
    // Short words alone look weak; prefer a run of at least two.
    return slice.length >= 2 || words.length < 2 ? slice : words.slice(0, 4);
  }

  private spawn(
    list: Spawner[],
    env: Env,
    rng: Rng,
    now: number,
    beat: number,
    down: boolean
  ) {
    const { intensity, reduced } = this.opts;
    for (let attempt = 0; attempt < 3; attempt++) {
      const fx = pickWeighted(rng, list, (s) => {
        if (intensity < s.minIntensity) return 0;
        if (reduced && !s.reducedOk) return 0;
        if (s.downbeatOnly && !down) return 0;
        if ((this.lastUsed.get(s.id) ?? -99) + s.cooldown > beat) return 0;
        if (this.active.some((a) => a.id === s.id)) return 0;
        return (
          s.weight *
          (s.id === 'confetti' && down ? 2.5 : 1) *
          this.bias(s.id, now)
        );
      });
      if (!fx) return;
      if (
        fx.bright &&
        !this.acquireFlash(now, fx.id === 'strobe' ? 2 : 1, env.beatMs)
      )
        continue;
      this.lastUsed.set(fx.id, beat);
      this.add(fx.spawn(env, rng, now));
      return;
    }
  }

  /** Flash limiter: <= 3 per second and never closer than ~340 ms. */
  private acquireFlash(now: number, pulses: number, beatMs: number) {
    this.flashTimes = this.flashTimes.filter((t) => now - t < 1000);
    const last = this.flashTimes[this.flashTimes.length - 1] ?? -1e9;
    if (this.flashTimes.length + pulses > MAX_FLASHES_PER_SEC) return false;
    if (now - last < MIN_FLASH_GAP_MS) return false;
    this.flashTimes.push(now);
    if (pulses > 1) this.flashTimes.push(now + Math.max(380, beatMs * 0.5));
    return true;
  }

  private add(list: ActiveFx[]) {
    for (const fx of list) this.active.push(fx);
    while (this.active.length > MAX_ACTIVE) {
      // Drop the oldest that is not a long-running ambience.
      this.active.shift();
    }
    if (!this.raf && !this.disposed) {
      this.lastFrame = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private makeEnv(amp: number, beatMs: number, seed: number): Env {
    return {
      w: this.w,
      h: this.h,
      u: Math.min(this.w, this.h) / 100,
      pal: this.opts.palette,
      amp,
      reduced: this.opts.reduced,
      beatMs,
      seed,
    };
  }

  /* ---------------------------------------------------------------- audio */

  /** Recent bass / treble hit strength (0..1, decays in ~0.5 s). */
  private recent(hit: { at: number; str: number }, now: number) {
    return hit.str * Math.exp(-(now - hit.at) / 450);
  }

  /** Weight multiplier of an effect on the beat grid given the latest audio hits. */
  private bias(id: string, now: number) {
    if (id === 'zoom' || id === 'shake' || id === 'ring')
      return 1 + 2.5 * this.recent(this.bassHit, now);
    if (id === 'glitch' || id === 'chroma')
      return 1 + 2.5 * this.recent(this.trebleHit, now);
    return 1;
  }

  /**
   * Feed the layer with a spectrum frame (every animation frame while playing).
   * - level -> breathing vignette (pure CSS opacity / scale, no canvas work)
   * - strong bass onsets -> ring / zoom punch / shake
   * - treble spikes -> chroma / glitch
   * Needs live audio (`frame.real`): the fake fallback never fires these.
   */
  onAudio(f: SpectrumFrame, now: number) {
    if (this.disposed) return;
    const dt = Math.min(0.1, Math.max(0.001, (now - this.lastAudioAt) / 1000));
    this.lastAudioAt = now;
    const { intensity } = this.opts;
    const on = f.playing && intensity > 0.01;
    const target = on ? f.level : 0;
    this.level +=
      (target - this.level) *
      (1 - Math.exp(-(target > this.level ? 9 : 2.2) * dt));
    this.levelAvg += (this.level - this.levelAvg) * (1 - Math.exp(-0.35 * dt));
    this.paintBreath();

    const live = on && f.real && !document.hidden;
    const bassRise = f.bass - this.bassAvg;
    const trebleRise = f.treble - this.trebleAvg;
    const follow = 1 - Math.exp(-1.8 * dt);
    this.bassAvg += (f.bass - this.bassAvg) * follow;
    this.trebleAvg += (f.treble - this.trebleAvg) * follow;
    if (!live || now - this.lastHitAny < MIN_HIT_GAP_MS) return;

    if (f.bass > 0.4 && bassRise > 0.11 && now - this.bassHit.at > 220) {
      const str = clamp(bassRise / 0.3);
      this.bassHit = { at: now, str };
      if (str > 0.4 && this.fireHit(BASS_SET, now, str)) return;
    }
    if (f.treble > 0.3 && trebleRise > 0.1 && now - this.trebleHit.at > 350) {
      const str = clamp(trebleRise / 0.25);
      this.trebleHit = { at: now, str };
      if (str > 0.45) this.fireHit(TREBLE_SET, now, str);
    }
  }

  private fireHit(
    set: readonly { id: string; weight: number; gapMs: number }[],
    now: number,
    strength: number
  ) {
    const { intensity, reduced } = this.opts;
    this.syncTrack();
    const seed = hashString(this.trackId || 'none');
    const rng = createRng(mixSeed(seed, 0x417, this.hitIdx++));
    const entry = pickWeighted(rng, set, (e) => {
      const sp = SPAWNER_BY_ID[e.id];
      if (!sp || intensity < sp.minIntensity) return 0;
      if (reduced && !sp.reducedOk) return 0;
      if (now - (this.lastHitFx.get(e.id) ?? -1e9) < e.gapMs) return 0;
      if (this.active.some((a) => a.id === e.id)) return 0;
      return e.weight;
    });
    if (!entry) return false;
    const sp = SPAWNER_BY_ID[entry.id];
    if (sp.bright && !this.acquireFlash(now, 1, this.beatMs)) return false;
    const amp = clamp(
      intensity * (0.55 + 0.45 * strength) * (0.8 + 0.3 * this.level)
    );
    this.lastHitFx.set(entry.id, now);
    this.lastHitAny = now;
    this.add(
      sp.spawn(
        this.makeEnv(reduced ? amp * 0.5 : amp, this.beatMs, seed),
        rng,
        now
      )
    );
    return true;
  }

  /** Vignette "breathing": opacity and size follow the smoothed loudness. */
  private paintBreath() {
    const el = this.breathEl;
    if (!el) return;
    const { intensity, reduced } = this.opts;
    // Loudness plus its swing around the slow average, so a constantly loud track still breathes.
    const swing = clamp(this.level - this.levelAvg, -0.3, 0.3);
    const raw =
      intensity > 0.01
        ? (0.1 * Math.min(1, this.level * 8) + 0.5 * this.level + 1.4 * swing) *
          (0.35 + 0.65 * intensity)
        : 0;
    const op = clamp(raw * (reduced ? 0.5 : 1), 0, 1);
    if (Math.abs(op - this.breathOp) < 0.012) return;
    this.breathOp = op;
    el.style.opacity = op.toFixed(2);
    el.style.transform = `scale(${(reduced ? 1 : 1.1 - 0.1 * clamp(this.level * 1.4)).toFixed(3)})`;
  }

  /* --------------------------------------------------------------- render */

  private frame = (now: number) => {
    this.raf = 0;
    if (this.disposed) return;
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    const mods: Mods = { sx: 0, sy: 0, zoom: 1, hue: 0, sat: 1 };

    for (let i = this.active.length - 1; i >= 0; i--) {
      if (now - this.active[i].start >= this.active[i].dur)
        this.active.splice(i, 1);
    }
    for (const fx of this.active) {
      const p = clamp((now - fx.start) / fx.dur);
      // Each fx carries its own env; draw/mod read it through closures.
      c.save();
      fx.draw?.(c, p, this.envFor(), dt, now);
      c.restore();
      fx.mod?.(p, this.envFor(), mods, now);
    }
    this.applyMods(mods);

    if (this.active.length) {
      this.raf = requestAnimationFrame(this.frame);
    } else {
      c.clearRect(0, 0, this.w, this.h);
    }
  };

  private envFor(): Env {
    return {
      w: this.w,
      h: this.h,
      u: Math.min(this.w, this.h) / 100,
      pal: this.opts.palette,
      amp: this.opts.intensity,
      reduced: this.opts.reduced,
      beatMs: 500,
      seed: 0,
    };
  }

  private applyMods(m: Mods) {
    const s = this.root.style;
    const lim = this.opts.reduced ? 0 : 1;
    s.setProperty('--fx-shake-x', `${(m.sx * lim).toFixed(2)}px`);
    s.setProperty('--fx-shake-y', `${(m.sy * lim).toFixed(2)}px`);
    s.setProperty('--fx-zoom', (1 + (m.zoom - 1) * lim).toFixed(4));
    s.setProperty('--fx-hue', `${(m.hue * lim).toFixed(1)}deg`);
    const on = Math.abs(m.hue) > 0.5 && !this.opts.reduced;
    if (on) {
      const f = `hue-rotate(${m.hue.toFixed(1)}deg) saturate(${m.sat.toFixed(2)})`;
      this.filterEl.style.backdropFilter = f;
      this.filterEl.style.setProperty('-webkit-backdrop-filter', f);
      this.filterOn = true;
    } else if (this.filterOn) {
      this.filterEl.style.backdropFilter = 'none';
      this.filterEl.style.setProperty('-webkit-backdrop-filter', 'none');
      this.filterOn = false;
    }
  }
}
