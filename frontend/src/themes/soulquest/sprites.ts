/**
 * Pixel-art data. A sprite is an array of equal-length rows; every character
 * maps to a colour in PALETTE ('.' is transparent). '#' follows currentColor
 * and '+' is currentColor at half strength, so one sprite can be re-tinted
 * from CSS.
 */
export type SpriteMap = readonly string[];

export const PALETTE: Record<string, string> = {
  '#': 'currentColor',
  '+': 'currentColor',
  h: '#e3d6ff',
  d: '#4a2bb0',
  w: '#f4f0ff',
  r: '#ff3b5c',
  g: '#ffd84d',
  k: '#05030b',
  v: '#7c4dff',
  l: '#a98bff',
};

export const SPRITES = {
  /** Big hero heart (13x11). */
  heartBig: [
    '..hh#...###..',
    '.hh###.#####.',
    '#h###########',
    '############d',
    '###########dd',
    '.##########d.',
    '..########d..',
    '...######d...',
    '....####d....',
    '.....#dd.....',
    '......d......',
  ],
  heart: [
    '.##.##.',
    '#######',
    '#######',
    '.#####.',
    '..###..',
    '...#...',
  ],
  heartRed: [
    '.rr.rr.',
    'rwrrrrr',
    'rrrrrrr',
    '.rrrrr.',
    '..rrr..',
    '...r...',
  ],
  chat: [
    '##########',
    '#........#',
    '#.####...#',
    '#........#',
    '#.######.#',
    '#........#',
    '##########',
    '...###....',
    '...##.....',
    '...#......',
  ],
  star: [
    '....#....',
    '....#....',
    '...###...',
    '#########',
    '.#######.',
    '..#####..',
    '..##.##..',
    '.##...##.',
    '.#.....#.',
  ],
  starGold: [
    '....g....',
    '....g....',
    '...ggg...',
    'ggggggggg',
    '.ggggggg.',
    '..ggggg..',
    '..gg.gg..',
    '.gg...gg.',
    '.g.....g.',
  ],
  chest: [
    '.##########.',
    '#..........#',
    '#..........#',
    '############',
    '#....##....#',
    '#....##....#',
    '#..........#',
    '############',
  ],
  map: [
    '#.########.#',
    '##.#....#.##',
    '##.#.##.#.##',
    '##.#.##.#.##',
    '##.#....#.##',
    '#.########.#',
  ],
  gear: [
    '....###....',
    '.#..###..#.',
    '.####.####.',
    '..##...##..',
    '###.....###',
    '###.....###',
    '###.....###',
    '..##...##..',
    '.####.####.',
    '.#..###..#.',
    '....###....',
  ],
  note: [
    '..#####',
    '..#...#',
    '..#....',
    '..#....',
    '..#....',
    '###....',
    '###....',
    '.#.....',
  ],
  phones: [
    '..#####..',
    '.#.....#.',
    '#.......#',
    '#.......#',
    '###...###',
    '###...###',
    '###...###',
  ],
  sparkle: [
    '...#...',
    '...#...',
    '..###..',
    '#######',
    '..###..',
    '...#...',
    '...#...',
  ],
  play: [
    '#......',
    '###....',
    '#####..',
    '#######',
    '#####..',
    '###....',
    '#......',
  ],
  pause: [
    '###.###',
    '###.###',
    '###.###',
    '###.###',
    '###.###',
    '###.###',
    '###.###',
  ],
  next: [
    '#.....#',
    '##....#',
    '###...#',
    '####..#',
    '###...#',
    '##....#',
    '#.....#',
  ],
  prev: [
    '#.....#',
    '#....##',
    '#...###',
    '#..####',
    '#...###',
    '#....##',
    '#.....#',
  ],
  volume: [
    '...#.....',
    '..##..#..',
    '####...#.',
    '####.#.#.',
    '####...#.',
    '..##..#..',
    '...#.....',
  ],
  mute: [
    '...#.....',
    '..##.#.#.',
    '####..#..',
    '####.#.#.',
    '####.....',
    '..##.....',
    '...#.....',
  ],
  plus: ['..#..', '..#..', '#####', '..#..', '..#..'],
  cross: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  check: ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'],
  pencil: [
    '.....##',
    '....###',
    '...###.',
    '..###..',
    '.###...',
    '.##....',
    '#......',
  ],
  trash: [
    '..###..',
    '#######',
    '.#####.',
    '.#.#.#.',
    '.#.#.#.',
    '.#.#.#.',
    '.#####.',
  ],
  up: ['...#...', '..###..', '.#####.', '#######'],
  down: ['#######', '.#####.', '..###..', '...#...'],
  link: [
    '.####....',
    '#....#...',
    '#..#####.',
    '#..#...#.',
    '.###...#.',
    '....#..#.',
    '.....###.',
  ],
  scroll: [
    '.########.',
    '#........#',
    '.#.####.#.',
    '.#......#.',
    '.#.####.#.',
    '.#......#.',
    '#........#',
    '.########.',
  ],
} as const satisfies Record<string, SpriteMap>;

export type SpriteName = keyof typeof SPRITES;

/** Run-length merge a sprite into one SVG path per colour key. */
export function spritePaths(map: SpriteMap): Record<string, string> {
  const out: Record<string, string> = {};
  map.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') {
        x += 1;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) end += 1;
      out[ch] = `${out[ch] ?? ''}M${x} ${y}h${end - x}v1h-${end - x}z`;
      x = end;
    }
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Scenery                                                             */
/* ------------------------------------------------------------------ */

type Rect = readonly [x: number, y: number, w: number, h: number];

export const CASTLE_W = 200;
export const CASTLE_H = 60;
const G = CASTLE_H;

function tower(x: number, top: number, w: number): Rect[] {
  const rects: Rect[] = [[x, top, w, G - top]];
  for (let i = 0; i < w; i += 2) rects.push([x + i, top - 2, 1, 2]);
  return rects;
}

function spire(cx: number, base: number, half: number): Rect[] {
  const rects: Rect[] = [];
  for (let j = 0; j <= half; j += 1) {
    rects.push([cx - (half - j), base - 2 - 2 * j, 2 * (half - j) + 1, 2]);
  }
  return rects;
}

const rectsToPath = (rects: readonly Rect[]) =>
  rects.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join('');

export const CASTLE = {
  far: rectsToPath([
    [0, 48, CASTLE_W, 12],
    ...tower(4, 38, 8),
    ...tower(18, 32, 6),
    ...spire(21, 32, 3),
    ...tower(32, 42, 10),
    ...tower(48, 36, 6),
    ...tower(142, 38, 8),
    ...tower(156, 30, 6),
    ...spire(159, 30, 3),
    ...tower(170, 40, 10),
    ...tower(186, 34, 8),
    ...spire(190, 34, 4),
  ]),
  near: rectsToPath([
    [76, 34, 48, 26],
    ...tower(76, 34, 48),
    ...tower(68, 26, 10),
    ...spire(73, 26, 4),
    ...tower(122, 26, 10),
    ...spire(127, 26, 4),
    ...tower(92, 20, 16),
    ...spire(100, 20, 7),
    ...tower(84, 30, 6),
    ...tower(110, 30, 6),
  ]),
  gate: rectsToPath([
    [94, 46, 12, 14],
    [96, 44, 8, 2],
  ]),
  windows: rectsToPath([
    [98, 26, 4, 6],
    [71, 31, 3, 4],
    [125, 31, 3, 4],
    [86, 40, 3, 4],
    [111, 40, 3, 4],
    [78, 46, 2, 3],
    [120, 46, 2, 3],
  ]),
};

/* ---- deterministic randomness so SSR/re-renders never reshuffle ---- */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FIELD_W = 200;
export const FIELD_H = 26;
const FLOWER_COLORS = ['#3b1f94', '#5233c4', '#7c4dff', '#a98bff', '#d9c9ff'];

/** A mound of tiny purple pixel flowers (one path per colour). */
export function buildFlowerField(): { color: string; d: string }[] {
  const rand = mulberry32(7);
  const buckets: string[] = FLOWER_COLORS.map(() => '');
  for (let x = 1; x < FIELD_W - 1; x += 2) {
    const t = (x - FIELD_W / 2) / (FIELD_W / 2 + 6);
    const surface = Math.round(
      FIELD_H - 5 - 17 * Math.sqrt(Math.max(0, 1 - t * t))
    );
    for (let y = Math.max(0, surface); y < FIELD_H - 1; y += 2) {
      if (rand() < 0.28) continue;
      const depth = (y - surface) / Math.max(1, FIELD_H - surface);
      // nearer the top: lighter flowers; deeper: darker
      const idx = Math.min(
        FLOWER_COLORS.length - 1,
        Math.max(0, Math.floor((1 - depth) * 3 + rand() * 2.4))
      );
      const px = x - 1 + (rand() < 0.5 ? 0 : 1);
      buckets[idx] += `M${px} ${y}h3v1h-3zM${px + 1} ${y - 1}h1v3h-1z`;
      // pale centre on brighter flowers
      if (idx >= 3 && rand() < 0.5)
        buckets[4] += `M${px + 1} ${y}h1v1h-1z`;
    }
  }
  return FLOWER_COLORS.map((color, i) => ({ color, d: buckets[i] })).filter(
    (b) => b.d
  );
}

export interface Petal {
  left: number;
  delay: number;
  duration: number;
  size: number;
  drift: number;
  tone: 0 | 1 | 2;
}

const petalRand = mulberry32(21);
export const PETALS: Petal[] = Array.from({ length: 22 }, () => ({
  left: Math.round(petalRand() * 100),
  delay: -Math.round(petalRand() * 14000) / 1000,
  duration: 9 + Math.round(petalRand() * 9000) / 1000,
  size: petalRand() < 0.35 ? 6 : 4,
  drift: Math.round((petalRand() - 0.5) * 80),
  tone: Math.floor(petalRand() * 3) as 0 | 1 | 2,
}));

/** Static twinkling "stars" for the night sky (percent coordinates). */
const skyRand = mulberry32(99);
export const SKY_STARS = Array.from({ length: 26 }, () => ({
  x: Math.round(skyRand() * 100),
  y: Math.round(skyRand() * 62),
  delay: Math.round(skyRand() * 3000) / 1000,
}));
