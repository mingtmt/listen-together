import type { CSSProperties } from 'react';

/** Tiny class-name joiner. */
export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(' ');

/** Typed helper for passing CSS custom properties through `style`. */
export const vars = (v: Record<string, string | number>) => v as CSSProperties;

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const ACCENT = '#ff74b1';
export const PALETTE = ['#ff74b1', '#b9a8ff', '#8fa8ff', '#ffd3e7', '#ffffff'];

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
