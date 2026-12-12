/**
 * Magnitude (dB) of the 10-band EQ chain, for drawing the response curve.
 * Mirrors the audio graph: first band low shelf, last band high shelf, the
 * rest peaking with Q 1.1 (RBJ cookbook biquads at a 48 kHz sample rate).
 */
const FS = 48000;
const Q = 1.1;

type Kind = 'low' | 'peak' | 'high';

function biquadDb(kind: Kind, f0: number, gainDb: number, f: number): number {
  if (gainDb === 0) return 0;
  const A = Math.pow(10, gainDb / 40);
  const w0 = (2 * Math.PI * f0) / FS;
  const cos = Math.cos(w0);
  const sin = Math.sin(w0);
  let b0: number, b1: number, b2: number, a0: number, a1: number, a2: number;
  if (kind === 'peak') {
    const al = sin / (2 * Q);
    b0 = 1 + al * A;
    b1 = -2 * cos;
    b2 = 1 - al * A;
    a0 = 1 + al / A;
    a1 = -2 * cos;
    a2 = 1 - al / A;
  } else {
    const al = (sin / 2) * Math.SQRT2; // shelf slope S = 1
    const k = 2 * Math.sqrt(A) * al;
    if (kind === 'low') {
      b0 = A * (A + 1 - (A - 1) * cos + k);
      b1 = 2 * A * (A - 1 - (A + 1) * cos);
      b2 = A * (A + 1 - (A - 1) * cos - k);
      a0 = A + 1 + (A - 1) * cos + k;
      a1 = -2 * (A - 1 + (A + 1) * cos);
      a2 = A + 1 + (A - 1) * cos - k;
    } else {
      b0 = A * (A + 1 + (A - 1) * cos + k);
      b1 = -2 * A * (A - 1 + (A + 1) * cos);
      b2 = A * (A + 1 + (A - 1) * cos - k);
      a0 = A + 1 - (A - 1) * cos + k;
      a1 = 2 * (A - 1 - (A + 1) * cos);
      a2 = A + 1 - (A - 1) * cos - k;
    }
  }
  const w = (2 * Math.PI * f) / FS;
  const c1 = Math.cos(w);
  const s1 = Math.sin(w);
  const c2 = Math.cos(2 * w);
  const s2 = Math.sin(2 * w);
  const nr = b0 + b1 * c1 + b2 * c2;
  const ni = -(b1 * s1 + b2 * s2);
  const dr = a0 + a1 * c1 + a2 * c2;
  const di = -(a1 * s1 + a2 * s2);
  return 10 * Math.log10((nr * nr + ni * ni) / (dr * dr + di * di));
}

/**
 * Total response in dB at `f` Hz for the given band centres/gains (+ preamp).
 */
export function responseDb(
  freqs: number[],
  gains: number[],
  preamp: number,
  f: number
): number {
  let db = preamp;
  const last = freqs.length - 1;
  for (let i = 0; i <= last; i++) {
    db += biquadDb(
      i === 0 ? 'low' : i === last ? 'high' : 'peak',
      freqs[i],
      gains[i],
      f
    );
  }
  return db;
}

/**
 * x position (0..1) of a frequency when the bands are laid out as equal
 * columns, i.e. octave-spaced from the first band centre.
 */
export function freqToX(freqs: number[], f: number): number {
  return (Math.log2(f / freqs[0]) + 0.5) / freqs.length;
}

export function xToFreq(freqs: number[], x: number): number {
  return freqs[0] * Math.pow(2, x * freqs.length - 0.5);
}
