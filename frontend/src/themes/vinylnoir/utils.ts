export const pad2 = (n: number) => String(n).padStart(2, '0');

/** Catalogue number for a playlist, e.g. "LT-007" (stable per list index). */
export const catalogNo = (i: number) => `LT-${String(i + 1).padStart(3, '0')}`;

/** Magazine issue line derived from today's date. */
export function issueInfo(date = new Date()) {
  return {
    vol: pad2(date.getFullYear() % 100),
    no: pad2(date.getMonth() + 1),
    year: date.getFullYear(),
  };
}

/** Quick vermilion palette handed to the experiences. */
export const ACCENT = '#ff4a1c';
export const PALETTE = ['#ff4a1c', '#efe7da', '#c9a45c', '#8a8277'];

/** Splits a tracklist into Side A / Side B (A gets the extra track). */
export const sideSplit = (n: number) => Math.ceil(n / 2);
export const sideOf = (i: number, n: number) => (i < sideSplit(n) ? 'A' : 'B');
