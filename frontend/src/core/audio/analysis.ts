import { audioEngine } from './audioEngine';

/**
 * One reading of the live audio per animation frame, shared by the beat clock
 * and the spectrum loop. `sampleAudio` returns null when there is no live
 * audio (not playing, autoplay-blocked, loading, errored).
 */

export interface AudioSample {
  now: number;
  sampleRate: number;
  /** Main analyser (fft 2048, smoothed): 0..255 mapped from -90..-20 dB. */
  freq: Uint8Array;
  binHz: number;
  /** Beat analyser (fft 1024, NOT smoothed), same scale. */
  flux: Uint8Array;
  fluxBinHz: number;
  /** Time domain (fft window), -1..1. */
  time: Float32Array;
  /** 128 points, signed peak per chunk. */
  waveform: Float32Array;
  /** RMS mapped from -50..0 dBFS to 0..1 (smoothed: fast attack, slow release). */
  level: number;
  /** Band energies 0..1 (smoothed). */
  bass: number;
  mid: number;
  treble: number;
}

export const DB_MIN = -90;
export const DB_MAX = -20;
const DB_SPAN = DB_MAX - DB_MIN;
const WAVE_POINTS = 128;
const CACHE_TOLERANCE_MS = 8;

let freq = new Uint8Array(0);
let flux = new Uint8Array(0);
let time = new Float32Array(0);
const waveform = new Float32Array(WAVE_POINTS);

let last: AudioSample | null = null;
let lastNow = -1e9;
let smLevel = 0;
let smBass = 0;
let smMid = 0;
let smTreble = 0;
let lastSampleAt = 0;

let heardSerial = -1;
let heardSound = false;

/**
 * Perceptual value 0..1 of an analyser byte at `hz`: the byte already is a dB
 * scale; a +2.5dB/octave tilt (around 700Hz) compensates the natural roll-off
 * of music so highs are visible.
 */
export function perceptual(byte: number, hz: number) {
  const tilt = Math.min(
    Math.max(2.5 * Math.log2(Math.max(hz, 20) / 700), -6),
    14
  );
  const v = (byte / 255 + tilt / DB_SPAN - 0.12) / 0.88;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function bandEnergy(data: Uint8Array, binHz: number, lo: number, hi: number) {
  const i0 = Math.max(1, Math.floor(lo / binHz));
  const i1 = Math.min(data.length - 1, Math.ceil(hi / binHz));
  let sum = 0;
  let n = 0;
  for (let i = i0; i <= i1; i++) {
    sum += perceptual(data[i], i * binHz);
    n++;
  }
  return n ? sum / n : 0;
}

const smooth = (prev: number, next: number, release: number) =>
  next > prev
    ? prev + (next - prev) * 0.7
    : prev * release + next * (1 - release);

export function sampleAudio(now: number): AudioSample | null {
  const engine = audioEngine;
  const an = engine.analyser;
  const bn = engine.beatAnalyser;
  if (!an || !bn || !engine.isLive()) {
    last = null;
    return null;
  }
  if (last && Math.abs(now - lastNow) < CACHE_TOLERANCE_MS) return last;

  if (freq.length !== an.frequencyBinCount) {
    freq = new Uint8Array(an.frequencyBinCount);
    time = new Float32Array(an.fftSize);
  }
  if (flux.length !== bn.frequencyBinCount) {
    flux = new Uint8Array(bn.frequencyBinCount);
  }
  an.getByteFrequencyData(freq);
  bn.getByteFrequencyData(flux);
  an.getFloatTimeDomainData(time);

  const sampleRate = an.context.sampleRate;
  const binHz = sampleRate / an.fftSize;
  const fluxBinHz = sampleRate / bn.fftSize;

  // RMS + waveform
  let sq = 0;
  let peak = 0;
  for (let i = 0; i < time.length; i++) {
    const v = time[i];
    sq += v * v;
    const a = v < 0 ? -v : v;
    if (a > peak) peak = a;
  }
  const rms = Math.sqrt(sq / time.length);
  const chunk = Math.floor(time.length / WAVE_POINTS);
  for (let p = 0; p < WAVE_POINTS; p++) {
    let best = 0;
    for (let i = p * chunk; i < (p + 1) * chunk; i++) {
      if (Math.abs(time[i]) > Math.abs(best)) best = time[i];
    }
    waveform[p] = best;
  }
  const db = rms > 1e-5 ? 20 * Math.log10(rms) : -100;
  const levelNow = Math.min(Math.max((db + 50) / 50, 0), 1);

  // The element may output silence if CORS is missing: track "heard anything".
  if (heardSerial !== engine.serial) {
    heardSerial = engine.serial;
    heardSound = false;
  }
  if (peak > 1e-4) heardSound = true;
  if (!heardSound && engine.audio.currentTime > 3) {
    last = null;
    return null;
  }

  // Frame-rate independent-ish smoothing (reset after long gaps).
  if (now - lastSampleAt > 500) {
    smLevel = smBass = smMid = smTreble = 0;
  }
  lastSampleAt = now;
  smLevel = smooth(smLevel, levelNow, 0.85);
  smBass = smooth(smBass, bandEnergy(freq, binHz, 30, 200), 0.85);
  smMid = smooth(smMid, bandEnergy(freq, binHz, 200, 2000), 0.85);
  smTreble = smooth(smTreble, bandEnergy(freq, binHz, 2000, 12000), 0.85);

  lastNow = now;
  last = {
    now,
    sampleRate,
    freq,
    binHz,
    flux,
    fluxBinHz,
    time,
    waveform,
    level: smLevel,
    bass: smBass,
    mid: smMid,
    treble: smTreble,
  };
  return last;
}

/** True when live audio is being analysed right now. */
export const isRealAudio = () => audioEngine.isLive();
