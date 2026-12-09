/** CSS color helpers shared by the experiences (any CSS color string works). */

export type RGB = [number, number, number];

export const DEFAULT_PALETTE = ['#ff2d95', '#22d3ee', '#a78bfa', '#facc15'];

let probe: CanvasRenderingContext2D | null = null;
const cache = new Map<string, RGB>();

/** Parses any browser-supported CSS color into 0..255 channels. */
export function parseColor(css: string, fallback: RGB = [255, 255, 255]): RGB {
  const hit = cache.get(css);
  if (hit) return hit;
  let rgb = fallback;
  try {
    if (!probe) {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      probe = c.getContext('2d', { willReadFrequently: true });
    }
    if (probe) {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = '#000';
      probe.fillStyle = css;
      probe.fillRect(0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      rgb = [d[0], d[1], d[2]];
    }
  } catch {
    /* keep fallback */
  }
  cache.set(css, rgb);
  return rgb;
}

function rgbToHsl([r, g, b]: RGB): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

/** Analogous + complementary companions of a color (used when a theme gives few colors). */
function companions(c: RGB): RGB[] {
  const [h, s, l] = rgbToHsl(c);
  const sat = Math.max(0.55, s);
  const lig = Math.min(0.68, Math.max(0.5, l));
  return [hslToRgb((h + 38) % 360, sat, lig), hslToRgb((h + 180) % 360, sat, lig), hslToRgb((h + 322) % 360, sat, lig)];
}

/** Palette of valid colors: accent first, then the theme palette, then derived companions. */
export function resolvePalette(accent?: string, palette?: string[]): RGB[] {
  const list: string[] = [];
  if (accent) list.push(accent);
  if (palette) list.push(...palette);
  const out = list.map((c) => parseColor(c, [0, 0, 0])).filter((c) => c[0] + c[1] + c[2] > 40);
  if (!out.length) return DEFAULT_PALETTE.map((c) => parseColor(c));
  for (const c of companions(out[0])) {
    if (out.length >= 4) break;
    out.push(c);
  }
  return out;
}

export const rgba = (c: RGB, a = 1) =>
  `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

export const mixRgb = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Pushes a color toward white (t > 0) or black (t < 0). */
export function shade(c: RGB, t: number): RGB {
  return t >= 0 ? mixRgb(c, [255, 255, 255], t) : mixRgb(c, [0, 0, 0], -t);
}

/** Cheap perceived brightness 0..1. */
export const luma = (c: RGB) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
