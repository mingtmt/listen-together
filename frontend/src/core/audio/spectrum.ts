import { getBeatSnapshot, subscribeFrame } from '@/core/beat/beatClock';
import { useRoomStore } from '@/stores/useRoomStore';
import type { BeatSnapshot, SpectrumFrame } from '@/types';
import { perceptual, sampleAudio, type AudioSample } from './analysis';

export interface SpectrumOptions {
  /** Number of log-spaced bands. Default 32. */
  bins?: number;
  /** Default 30. */
  minHz?: number;
  /** Default 16000. */
  maxHz?: number;
  /** 0..1: how slowly bars fall (attack is always fast). Default 0.55. */
  smoothing?: number;
}

type Listener = (frame: SpectrumFrame) => void;

/** Band layout for one (sampleRate, fftSize) pair. */
interface BandMap {
  key: string;
  lo: Float32Array; // fractional bin index of the lower edge
  hi: Float32Array;
  centerHz: Float32Array;
}

/** Per-hook-instance view: its own bands, smoothing state and output frame. */
export interface SpectrumView {
  readonly options: Required<SpectrumOptions>;
  frame: SpectrumFrame;
  compute(
    sample: AudioSample | null,
    beat: BeatSnapshot,
    now: number
  ): SpectrumFrame;
  /** Pull the current frame (computes one if the shared loop is not running). */
  get(): SpectrumFrame;
  subscribe(cb: Listener): () => void;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ATTACK = 0.7;

function buildBandMap(
  bins: number,
  minHz: number,
  maxHz: number,
  binHz: number,
  key: string
): BandMap {
  const lo = new Float32Array(bins);
  const hi = new Float32Array(bins);
  const centerHz = new Float32Array(bins);
  const ratio = maxHz / minHz;
  for (let k = 0; k < bins; k++) {
    const f0 = minHz * ratio ** (k / bins);
    const f1 = minHz * ratio ** ((k + 1) / bins);
    lo[k] = f0 / binHz;
    hi[k] = f1 / binHz;
    centerHz[k] = Math.sqrt(f0 * f1);
  }
  return { key, lo, hi, centerHz };
}

function createView(opts: SpectrumOptions = {}): SpectrumView {
  const options: Required<SpectrumOptions> = {
    bins: Math.max(2, Math.min(Math.round(opts.bins ?? 32), 256)),
    minHz: Math.max(20, opts.minHz ?? 30),
    maxHz: Math.min(20000, opts.maxHz ?? 16000),
    smoothing: clamp01(opts.smoothing ?? 0.55),
  };
  const n = options.bins;
  const frame: SpectrumFrame = {
    bins: new Float32Array(n),
    waveform: new Float32Array(128),
    bass: 0,
    mid: 0,
    treble: 0,
    level: 0,
    playing: false,
    real: false,
  };
  let map: BandMap | null = null;
  let lastComputed = -1e9;
  const target = new Float32Array(n);

  const fillReal = (s: AudioSample) => {
    const key = `${s.sampleRate}:${s.freq.length}`;
    if (!map || map.key !== key) {
      map = buildBandMap(n, options.minHz, options.maxHz, s.binHz, key);
    }
    const data = s.freq;
    const last = data.length - 1;
    for (let k = 0; k < n; k++) {
      const b0 = map.lo[k];
      const b1 = map.hi[k];
      const hz = map.centerHz[k];
      let v: number;
      if (b1 - b0 < 1) {
        // Narrower than one FFT bin: interpolate at the band centre.
        const pos = Math.min((b0 + b1) / 2, last - 1);
        const i = Math.max(0, Math.floor(pos));
        const f = pos - i;
        v = perceptual(data[i] * (1 - f) + data[i + 1] * f, hz);
      } else {
        const i0 = Math.max(1, Math.ceil(b0));
        const i1 = Math.min(last, Math.max(i0, Math.floor(b1)));
        let max = 0;
        let sum = 0;
        for (let i = i0; i <= i1; i++) {
          if (data[i] > max) max = data[i];
          sum += data[i];
        }
        const mean = sum / (i1 - i0 + 1);
        v = perceptual(0.65 * max + 0.35 * mean, hz);
      }
      target[k] = v ** 1.35;
    }
    frame.waveform!.set(s.waveform);
    frame.bass = s.bass;
    frame.mid = s.mid;
    frame.treble = s.treble;
    frame.level = s.level;
  };

  /** Gentle motion derived from the beat clock (no real audio available). */
  const fillFallback = (beat: BeatSnapshot, now: number) => {
    const t = now / 1000;
    const e = beat.energy;
    for (let k = 0; k < n; k++) {
      const tilt = 1 - (0.55 * k) / (n - 1);
      const idle =
        0.2 +
        0.1 * Math.sin(t * 1.3 + k * 0.7) +
        0.07 * Math.sin(t * 2.1 + k * 1.9);
      const punch = e * (0.35 + 0.15 * Math.sin(k * 1.3 + t * 0.5));
      target[k] = clamp01((idle + punch) * tilt);
    }
    const w = frame.waveform!;
    for (let i = 0; i < w.length; i++) {
      const x = i / w.length;
      w[i] =
        (0.25 + 0.5 * e) *
        (0.6 * Math.sin(2 * Math.PI * (3 * x + t * 0.7)) +
          0.4 * Math.sin(2 * Math.PI * (7 * x - t * 1.1)));
    }
    frame.bass = clamp01(0.25 + e * 0.6);
    frame.mid = clamp01(0.22 + e * 0.35);
    frame.treble = clamp01(0.15 + e * 0.25);
    frame.level = clamp01(0.3 + e * 0.4);
  };

  const view: SpectrumView = {
    options,
    frame,
    compute(sample, beat, now) {
      lastComputed = now;
      const playing = beat.playing;
      frame.playing = playing;
      if (!playing) {
        target.fill(0);
        frame.bass = frame.mid = frame.treble = frame.level = 0;
        frame.real = false;
      } else if (sample) {
        fillReal(sample);
        frame.real = true;
      } else {
        fillFallback(beat, now);
        frame.real = false;
      }
      const release = options.smoothing;
      const bins = frame.bins;
      for (let k = 0; k < n; k++) {
        const prev = bins[k];
        const next = target[k];
        bins[k] =
          next > prev
            ? prev + (next - prev) * ATTACK
            : prev * release + next * (1 - release);
      }
      if (!playing) {
        const w = frame.waveform!;
        for (let i = 0; i < w.length; i++) w[i] *= 0.8;
      }
      return frame;
    },
    get() {
      const now = performance.now();
      // Reuse the frame computed by the shared loop in this animation frame.
      if (Math.abs(now - lastComputed) < 8) return frame;
      const beat = getBeatSnapshot();
      return view.compute(beat.playing ? sampleAudio(now) : null, beat, now);
    },
    subscribe(cb) {
      return addSubscriber(view, cb);
    },
  };
  return view;
}

/* ------------------------------------------------------------- shared loop */

interface Subscriber {
  view: SpectrumView;
  cb: Listener;
}

const subscribers = new Set<Subscriber>();
let stopBeatFrames: (() => void) | null = null;
let stopRoomWatch: (() => void) | null = null;

const isDecayed = () => {
  for (const { view } of subscribers) {
    const bins = view.frame.bins;
    for (let k = 0; k < bins.length; k++) if (bins[k] > 0.004) return false;
  }
  return true;
};

function onFrame(beat: BeatSnapshot, now: number) {
  const sample = beat.playing ? sampleAudio(now) : null;
  const done = new Set<SpectrumView>();
  subscribers.forEach(({ view, cb }) => {
    if (!done.has(view)) {
      view.compute(sample, beat, now);
      done.add(view);
    }
    cb(view.frame);
  });
  // Nothing is playing and every bar has fallen: stop until playback resumes.
  if (!beat.playing && isDecayed()) {
    stopBeatFrames?.();
    stopBeatFrames = null;
  }
}

function ensureRunning() {
  if (subscribers.size > 0 && !stopBeatFrames) {
    stopBeatFrames = subscribeFrame(onFrame);
  }
}

function addSubscriber(view: SpectrumView, cb: Listener) {
  const sub: Subscriber = { view, cb };
  subscribers.add(sub);
  if (!stopRoomWatch) {
    // Restart the loop when playback (re)starts.
    stopRoomWatch = useRoomStore.subscribe((s, prev) => {
      if (
        s.isPlaying !== prev.isPlaying ||
        s.playlist.length !== prev.playlist.length
      ) {
        ensureRunning();
      }
    });
  }
  ensureRunning();
  return () => {
    subscribers.delete(sub);
    if (subscribers.size === 0) {
      stopBeatFrames?.();
      stopBeatFrames = null;
      stopRoomWatch?.();
      stopRoomWatch = null;
    }
  };
}

/** Creates a view (own band layout + smoothing). `useSpectrum` memoises one per hook call. */
export const createSpectrumView = createView;
