/*
 * Procedural sample synthesis for the ambient sounds. Every buffer is
 * generated in JS (no audio assets) the first time a sound is enabled.
 */
import { createRng, type Rng } from '../shared/seed';

type Fill = (data: Float32Array, ch: number, rng: Rng) => void;

export interface Loop {
  buffer: AudioBuffer;
  /** Loop end in seconds (the tail is cross-faded into the head). */
  loopEnd: number;
}

const TAU = Math.PI * 2;

/** Cross-fades the tail into the head so the loop has no click. */
function loopFix(data: Float32Array, n: number) {
  const len = data.length;
  for (let i = 0; i < n; i++) {
    const w = i / n;
    data[i] = data[i] * w + data[len - n + i] * (1 - w);
  }
}

function normalize(data: Float32Array[], peak: number) {
  let max = 1e-6;
  for (const d of data) for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  const g = peak / max;
  for (const d of data) for (let i = 0; i < d.length; i++) d[i] *= g;
}

function make(
  ctx: BaseAudioContext,
  seconds: number,
  channels: number,
  seed: number,
  fill: Fill,
  peak = 0.8,
  fadeSec = 0.06
): Loop {
  const sr = ctx.sampleRate;
  const len = Math.floor(seconds * sr);
  const buffer = ctx.createBuffer(channels, len, sr);
  const rng = createRng(seed);
  const chans: Float32Array[] = [];
  for (let c = 0; c < channels; c++) {
    const d = buffer.getChannelData(c);
    fill(d, c, rng);
    chans.push(d);
  }
  normalize(chans, peak);
  const fade = Math.floor(fadeSec * sr);
  for (const d of chans) loopFix(d, fade);
  return { buffer, loopEnd: (len - fade) / sr };
}

/** Exponential-decay noise pop added at index i. */
function pop(d: Float32Array, i: number, len: number, amp: number, rng: Rng, crisp = true) {
  let prev = 0;
  const tau = Math.max(2, len / 4);
  for (let k = 0; k < len && i + k < d.length; k++) {
    const n = rng() * 2 - 1;
    const v = crisp ? n - prev * 0.6 : n;
    prev = n;
    d[i + k] += v * amp * Math.exp(-k / tau);
  }
}

export function synthRain(ctx: BaseAudioContext): Loop {
  const sr = ctx.sampleRate;
  return make(ctx, 10, 2, 11, (d, _c, rng) => {
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const w = rng() * 2 - 1;
      lp += 0.55 * (w - lp);
      d[i] = lp * 0.28 + w * 0.06;
    }
    // Individual drops hitting leaves / window sill.
    const drops = Math.floor((d.length / sr) * 70);
    for (let n = 0; n < drops; n++) {
      pop(d, Math.floor(rng() * (d.length - 400)), 14 + Math.floor(rng() * 40), 0.12 + rng() ** 3 * 0.7, rng);
    }
  });
}

export function synthFire(ctx: BaseAudioContext): Loop {
  const sr = ctx.sampleRate;
  return make(ctx, 8, 2, 23, (d, _c, rng) => {
    let b = 0;
    let rumble = 0;
    for (let i = 0; i < d.length; i++) {
      const w = rng() * 2 - 1;
      b += 0.04 * (w - b);
      rumble += 0.004 * (w - rumble);
      // Flicker of the roar.
      const flick = 0.75 + 0.25 * Math.sin((i / sr) * TAU * 0.7) * Math.sin((i / sr) * TAU * 1.9 + 1);
      d[i] = (b * 0.5 + rumble * 2.2) * flick;
    }
    const pops = Math.floor((d.length / sr) * 9);
    for (let n = 0; n < pops; n++) {
      const at = Math.floor(rng() * (d.length - sr * 0.2));
      const big = rng() > 0.86;
      pop(d, at, big ? 700 + Math.floor(rng() * 700) : 40 + Math.floor(rng() * 260), big ? 0.8 : 0.15 + rng() ** 2 * 0.5, rng);
      if (rng() > 0.55) {
        // Small cluster of sparks.
        for (let k = 0; k < 3; k++) pop(d, at + Math.floor(rng() * 2500), 20 + Math.floor(rng() * 60), 0.1 + rng() * 0.25, rng);
      }
    }
  }, 0.85);
}

export function synthWaves(ctx: BaseAudioContext): Loop {
  const sr = ctx.sampleRate;
  const secs = 12;
  return make(ctx, secs, 2, 37, (d, ch, rng) => {
    let lp = 0;
    let slow = 0;
    const shift = ch * 0.9;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const ph = (t / secs) * TAU;
      // Periodic swell made of harmonics of the loop length (2 and 3 cycles).
      const s = 0.55 * Math.sin(ph * 2 + shift) + 0.35 * Math.sin(ph * 3 + 1.7 + shift) + 0.1 * Math.sin(ph * 5 + shift);
      const env = Math.pow(Math.max(0, 0.5 + 0.5 * s), 2.4);
      const w = rng() * 2 - 1;
      const a = 0.012 + 0.5 * env;
      lp += a * (w - lp);
      slow += 0.01 * (w - slow);
      d[i] = lp * (0.25 + env * 1.4) + slow * 0.8 * (0.3 + env);
    }
  }, 0.8, 0.5);
}

export function synthCrickets(ctx: BaseAudioContext): Loop {
  const sr = ctx.sampleRate;
  return make(ctx, 8, 1, 53, (d, _ch, rng) => {
    const crickets = [0, 1, 2].map(() => ({
      f: 4100 + rng() * 1200,
      period: 0.55 + rng() * 0.5,
      offset: rng() * 2,
      amp: 0.5 + rng() * 0.5,
      pulse: 34 + rng() * 12,
      phase: rng() * TAU,
    }));
    for (const c of crickets) {
      for (let i = 0; i < d.length; i++) {
        const t = i / sr + c.offset;
        const u = (t % c.period) / c.period;
        // Chirp = 3 trills at the start of each period.
        const inChirp = u < 0.4 ? Math.sin((u / 0.4) * Math.PI) : 0;
        if (inChirp <= 0) continue;
        const pulses = Math.max(0, Math.sin(t * TAU * c.pulse)) ** 1.5;
        c.phase += (TAU * c.f) / sr;
        d[i] += Math.sin(c.phase) * pulses * inChirp * c.amp * 0.3;
      }
    }
  }, 0.7, 0.1);
}

export function synthVinyl(ctx: BaseAudioContext): Loop {
  const sr = ctx.sampleRate;
  const rev = 60 / 33.3;
  return make(ctx, rev * 5, 1, 71, (d, _c, rng) => {
    let prev = 0;
    for (let i = 0; i < d.length; i++) {
      const w = rng() * 2 - 1;
      d[i] = (w - prev * 0.85) * 0.05; // bright hiss
      prev = w;
    }
    const pops = Math.floor((d.length / sr) * 11);
    for (let n = 0; n < pops; n++) {
      pop(d, Math.floor(rng() * (d.length - 200)), 6 + Math.floor(rng() * 50), 0.1 + rng() ** 4 * 1.0, rng);
    }
    // Once-per-revolution tick + soft thump of a slight warp.
    for (let r = 0; r < 5; r++) {
      const at = Math.floor(r * rev * sr + 0.3 * sr);
      pop(d, at, 90, 0.7, rng);
      for (let k = 0; k < 0.09 * sr && at + k < d.length; k++) {
        d[at + k] += Math.sin((k / sr) * TAU * 55) * Math.exp(-k / (0.03 * sr)) * 0.25;
      }
    }
  }, 0.8, 0.02);
}

/** Chamberlin state-variable band-pass. */
class Bandpass {
  low = 0;
  band = 0;
  f = 0;
  q = 1;
  set(fc: number, Q: number, sr: number) {
    this.f = 2 * Math.sin((Math.PI * fc) / sr);
    this.q = 1 / Q;
  }
  run(x: number) {
    this.low += this.f * this.band;
    const high = x - this.low - this.q * this.band;
    this.band += this.f * high;
    return this.band;
  }
}

export function synthCafe(ctx: BaseAudioContext): Loop {
  const sr = ctx.sampleRate;
  return make(ctx, 10, 1, 89, (d, _ch, rng) => {
    const voices = 6;
    for (let v = 0; v < voices; v++) {
      const pan = (v / (voices - 1)) * 0.9 + 0.05;
      const gain = 0.6 + 0.4 * Math.sin(pan * 3);
      const male = rng() > 0.5;
      const basePitch = male ? 105 + rng() * 30 : 190 + rng() * 50;
      const f1 = new Bandpass();
      const f2 = new Bandpass();
      let syl = 0; // syllable remaining samples
      let silence = 0;
      let sylLen = 1;
      let pitch = basePitch;
      let phase = 0;
      for (let i = 0; i < d.length; i++) {
        if (syl <= 0 && silence <= 0) {
          // New syllable or a pause between phrases.
          if (rng() < 0.18) {
            silence = Math.floor((0.2 + rng() * 1.2) * sr);
          } else {
            sylLen = Math.floor((0.09 + rng() * 0.16) * sr);
            syl = sylLen;
            pitch = basePitch * (0.85 + rng() * 0.35);
            f1.set(320 + rng() * 520, 5, sr);
            f2.set(950 + rng() * 1500, 6, sr);
          }
        }
        let amp = 0;
        if (syl > 0) {
          const u = 1 - syl / sylLen;
          amp = Math.sin(u * Math.PI) ** 0.8;
          syl--;
        } else if (silence > 0) {
          silence--;
        }
        phase += pitch / sr;
        const saw = (phase % 1) * 2 - 1;
        const src = saw * 0.6 + (rng() * 2 - 1) * 0.5;
        const x = f1.run(src) + f2.run(src) * 0.7;
        d[i] += x * amp * 0.5 * gain;
      }
    }
    // Cups & spoons.
    const clinks = 3;
    for (let n = 0; n < clinks; n++) {
      const at = Math.floor(rng() * (d.length - sr));
      const f = 2600 + rng() * 2400;
      const a = 0.05 + rng() * 0.07;
      for (let k = 0; k < 0.35 * sr; k++) {
        const e = Math.exp(-k / (0.06 * sr));
        d[at + k] += (Math.sin((k / sr) * TAU * f) + 0.5 * Math.sin((k / sr) * TAU * f * 2.76)) * e * a;
      }
    }
  }, 0.7, 0.3);
}

/** Shared brown / pink noise sources (wind, thunder). */
export function synthBrown(ctx: BaseAudioContext, seconds = 8): Loop {
  return make(ctx, seconds, 1, 101, (d, _c, rng) => {
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = rng() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
  }, 0.9, 0.3);
}

export function synthPink(ctx: BaseAudioContext, seconds = 10): Loop {
  return make(ctx, seconds, 2, 131, (d, _c, rng) => {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = rng() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
  }, 0.9, 0.3);
}
