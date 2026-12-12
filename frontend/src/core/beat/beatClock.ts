import { sampleAudio, type AudioSample } from '@/core/audio/analysis';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { useRoomStore } from '@/stores/useRoomStore';
import type { BeatSnapshot } from '@/types';

/**
 * Beat clock.
 *
 * - 'auto' + live audio: beats come from real onset detection (spectral flux
 *   of the low frequencies with an adaptive threshold), the tempo is estimated
 *   from inter-onset intervals and a free-running clock keeps the phase between
 *   onsets; `energy` follows the real loudness.
 * - otherwise (no live audio: autoplay-blocked, loading; or bpmSource 'manual'):
 *   the BPM clock (usePlayerStore.bpm) simulates the beat.
 *
 * The rAF loop runs only while something is subscribed.
 */

type Listener = (snapshot: BeatSnapshot, now: number) => void;

const beatListeners = new Set<Listener>();
const frameListeners = new Set<Listener>();

let position = 0; // in beats
let lastBeat = -1;
let lastFrame = 0;
let raf = 0;

/* ------------------------------------------------------- onset detection */

const MIN_ONSET_GAP_MS = 250;
const FLUX_HISTORY = 90;
const BPM_FOLD_MIN = 75;
const BPM_FOLD_MAX = 170;

const det = {
  live: false,
  loud: 0,
  prev: null as Uint8Array | null,
  history: [] as number[],
  flux1: 0, // flux of the previous frame
  flux2: 0,
  lastOnsetAt: -1e9,
  onsetStrength: 0,
  iois: [] as number[],
  bpmEst: null as number | null,
  jumpVotes: 0,
  offGrid: 0,
};

function resetDetector() {
  det.prev = null;
  det.history.length = 0;
  det.flux1 = det.flux2 = 0;
  det.lastOnsetAt = -1e9;
  det.onsetStrength = 0;
  det.iois.length = 0;
  det.bpmEst = null;
  det.jumpVotes = 0;
  det.offGrid = 0;
}

const foldBpm = (periodMs: number) => {
  let bpm = 60000 / periodMs;
  while (bpm < BPM_FOLD_MIN) bpm *= 2;
  while (bpm >= BPM_FOLD_MAX) bpm /= 2;
  return bpm;
};

function median(values: number[]) {
  const s = values.slice().sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function updateTempo(ioi: number) {
  if (ioi < MIN_ONSET_GAP_MS || ioi > 2000) return;
  det.iois.push(ioi);
  if (det.iois.length > 16) det.iois.shift();
  if (det.iois.length < 4) return;
  const est = median(det.iois.map(foldBpm));
  if (det.bpmEst === null) {
    det.bpmEst = est;
  } else if (Math.abs(est / det.bpmEst - 1) < 0.1) {
    det.bpmEst += (est - det.bpmEst) * 0.25;
    det.jumpVotes = 0;
  } else if (++det.jumpVotes >= 3) {
    det.bpmEst = est;
    det.jumpVotes = 0;
  }
  const rounded = Math.round(det.bpmEst ?? 0);
  const store = usePlayerStore.getState();
  if (rounded && rounded !== store.bpm) store.setBpm(rounded);
}

/** Phase handling when an onset arrives (position is in beats). */
function alignToOnset() {
  const stable = det.iois.length >= 4 && det.bpmEst !== null;
  const floor = Math.floor(position);
  const phase = position - floor;
  if (!stable) {
    position = floor + 1;
    det.offGrid = 0;
  } else if (phase < 0.25) {
    position = floor + phase * 0.4; // slightly late: pull the grid back
    det.offGrid = 0;
  } else if (phase > 0.75) {
    position = floor + 1; // slightly early: take the beat now
    det.offGrid = 0;
  } else if (++det.offGrid >= 4) {
    position = floor + 1; // consistently off-grid: re-lock
    det.offGrid = 0;
  }
}

function detectOnsets(sample: AudioSample) {
  const cur = sample.flux;
  const prev = det.prev;
  if (!prev || prev.length !== cur.length) {
    det.prev = cur.slice();
    return;
  }
  const bin = sample.fluxBinHz;
  const lowLo = Math.max(1, Math.round(40 / bin));
  const lowHi = Math.max(lowLo, Math.round(220 / bin));
  const midHi = Math.min(cur.length - 1, Math.round(2000 / bin));
  let low = 0;
  for (let i = lowLo; i <= lowHi; i++) low += Math.max(0, cur[i] - prev[i]);
  let mid = 0;
  for (let i = lowHi + 1; i <= midHi; i++) mid += Math.max(0, cur[i] - prev[i]);
  const flux =
    low / ((lowHi - lowLo + 1) * 255) +
    (0.3 * mid) / (Math.max(1, midHi - lowHi) * 255);
  prev.set(cur);

  const hist = det.history;
  let sum = 0;
  for (const v of hist) sum += v;
  const mean = hist.length ? sum / hist.length : 0;
  let varSum = 0;
  for (const v of hist) varSum += (v - mean) ** 2;
  const std = hist.length ? Math.sqrt(varSum / hist.length) : 0;
  const threshold = Math.max(0.03, mean + 1.6 * std);

  // Peak pick one frame late: the previous frame is a local maximum.
  const candidate = det.flux1;
  const isPeak =
    candidate > det.flux2 && candidate >= flux && candidate > threshold;
  const now = sample.now;
  if (
    isPeak &&
    hist.length > 20 &&
    sample.level > 0.05 &&
    now - det.lastOnsetAt >= MIN_ONSET_GAP_MS
  ) {
    const ioi = now - det.lastOnsetAt;
    det.lastOnsetAt = now;
    det.onsetStrength = Math.min(
      Math.max(candidate / (threshold * 2.2), 0.45),
      1
    );
    if (ioi < 2000) updateTempo(ioi);
    alignToOnset();
  }

  hist.push(flux);
  if (hist.length > FLUX_HISTORY) hist.shift();
  det.flux2 = det.flux1;
  det.flux1 = flux;
}

/* ------------------------------------------------------------- snapshot */

function currentBpm(useReal: boolean) {
  const stored = usePlayerStore.getState().bpm;
  return useReal && det.bpmEst ? det.bpmEst : stored;
}

export function getBeatSnapshot(): BeatSnapshot {
  const { bpmSource } = usePlayerStore.getState();
  const { isPlaying, playlist } = useRoomStore.getState();
  const playing = isPlaying && playlist.length > 0;
  const real = playing && det.live && bpmSource === 'auto';
  const bpm = currentBpm(real);
  const beat = Math.floor(position);
  const phase = position - beat;
  const accent = beat % 4 === 0 ? 1 : 0.75;
  const gridPulse = accent * (1 - phase) ** 2;

  let energy = 0;
  if (playing) {
    if (real) {
      const sinceOnset = performance.now() - det.lastOnsetAt;
      const onsetPulse = det.onsetStrength * Math.exp(-sinceOnset / 180);
      const confidence = sinceOnset < 2500 ? 1 : 0;
      const pulse = Math.max(onsetPulse, 0.5 * gridPulse * confidence);
      energy = Math.min(1, 0.4 * det.loud + 0.6 * pulse);
    } else if (det.live) {
      // manual tempo, real loudness
      energy = gridPulse * (0.35 + 0.65 * det.loud);
    } else {
      energy = gridPulse;
    }
  }
  return { beat, phase, bpm, energy, playing, real };
}

function tick(now: number) {
  const dt = Math.max(0, Math.min((now - lastFrame) / 1000, 0.25));
  lastFrame = now;

  const { isPlaying, playlist } = useRoomStore.getState();
  const wasPlaying = isPlaying && playlist.length > 0;
  const sample = wasPlaying ? sampleAudio(now) : null;
  det.live = !!sample;
  const auto = usePlayerStore.getState().bpmSource === 'auto';

  const before = getBeatSnapshot();
  if (before.playing) position += (dt * before.bpm) / 60;

  if (sample) {
    det.loud = sample.level;
    if (auto) detectOnsets(sample);
    else det.prev = null;
  } else {
    det.prev = null;
    det.loud = 0;
  }

  const snapshot = getBeatSnapshot();
  if (snapshot.playing && snapshot.beat > lastBeat) {
    lastBeat = snapshot.beat;
    beatListeners.forEach((l) => l(snapshot, now));
  }
  frameListeners.forEach((l) => l(snapshot, now));

  raf = requestAnimationFrame(tick);
}

function subscribe(set: Set<Listener>, listener: Listener) {
  set.add(listener);
  if (!raf) {
    lastFrame = performance.now();
    raf = requestAnimationFrame(tick);
  }
  return () => {
    set.delete(listener);
    if (beatListeners.size + frameListeners.size === 0) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

/** Called once per beat while playing. Returns an unsubscribe function. */
export const subscribeBeat = (listener: (snapshot: BeatSnapshot) => void) =>
  subscribe(beatListeners, listener);

/** Called on every animation frame (for canvas / WebGL). Returns an unsubscribe function. */
export const subscribeFrame = (
  listener: (snapshot: BeatSnapshot, now: number) => void
) => subscribe(frameListeners, listener);

/** Manual tempo: switches bpmSource to 'manual' and sets the BPM. */
export function setManualBpm(bpm: number) {
  const store = usePlayerStore.getState();
  store.setBpmSource('manual');
  store.setBpm(bpm);
}

const taps: number[] = [];

/** Call on each tap; switches to manual tempo, sets the BPM from the recent tap intervals and aligns the beat to the tap. */
export function tapTempo() {
  const store = usePlayerStore.getState();
  store.setBpmSource('manual');
  const now = performance.now();
  if (taps.length && now - taps[taps.length - 1] > 2000) taps.length = 0;
  taps.push(now);
  if (taps.length > 6) taps.shift();
  if (taps.length >= 2) {
    const avg = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
    store.setBpm(60000 / avg);
  }
  position = Math.floor(position) + 1;
}

// A new track starts on beat 0 with a fresh detector.
useRoomStore.subscribe((state, prev) => {
  if (
    state.playlist[state.currentIdx]?.id !== prev.playlist[prev.currentIdx]?.id
  ) {
    position = 0;
    lastBeat = -1;
    resetDetector();
  }
});
