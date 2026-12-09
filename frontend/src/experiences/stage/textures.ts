import type { RGB } from '../shared/color';
import { mixRgb, rgba, shade } from '../shared/color';

const FONT = 'Inter, "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif';

export interface ScreenInfo {
  title: string;
  artist: string;
  index: number;
  total: number;
  img: HTMLImageElement | null;
  pal: RGB[];
}

export const SCREEN_W = 1024;
export const SCREEN_H = 448;

/** Static content of the LED wall (thumbnail, labels). Title scrolls separately. */
export function drawScreen(canvas: HTMLCanvasElement, info: ScreenInfo) {
  const c = canvas.getContext('2d')!;
  const { pal, img } = info;
  const W = SCREEN_W;
  const H = SCREEN_H;
  c.clearRect(0, 0, W, H);

  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, rgba(shade(pal[0], -0.75), 1));
  bg.addColorStop(0.5, rgba(shade(pal[1] ?? pal[0], -0.82), 1));
  bg.addColorStop(1, rgba(shade(pal[2] ?? pal[0], -0.7), 1));
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  if (img && img.naturalWidth) {
    // Blurred backdrop: draw tiny, upscale with smoothing.
    const tiny = document.createElement('canvas');
    tiny.width = 32;
    tiny.height = 18;
    tiny.getContext('2d')!.drawImage(img, 0, 0, 32, 18);
    c.globalAlpha = 0.75;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(tiny, -40, -40, W + 80, H + 80);
    c.globalAlpha = 1;
    const dim = c.createLinearGradient(0, 0, 0, H);
    dim.addColorStop(0, 'rgba(0,0,0,0.25)');
    dim.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = dim;
    c.fillRect(0, 0, W, H);

    // Sharp cover (center-cropped 16:9 -> hqdefault has letterbox bars, crop them).
    const size = 260;
    const x = 78;
    const y = 54;
    c.save();
    c.shadowColor = rgba(pal[0], 0.9);
    c.shadowBlur = 40;
    c.fillStyle = '#000';
    c.fillRect(x, y, size * 1.3, size);
    c.restore();
    const sw = img.naturalWidth;
    const sh = img.naturalHeight;
    // YouTube hq thumbnails are 4:3 with black bars; use the middle 16:9.
    const cropH = sw * (9 / 16) > sh ? sh : sw * (9 / 16);
    const cropW = cropH * (16 / 9);
    c.drawImage(img, (sw - cropW) / 2, (sh - cropH) / 2, cropW, cropH, x, y, size * 1.3, size);
    c.lineWidth = 4;
    c.strokeStyle = rgba(shade(pal[0], 0.35), 0.95);
    c.strokeRect(x, y, size * 1.3, size);
  } else {
    // No cover: animated-looking graphic placeholder.
    for (let i = 0; i < 6; i++) {
      c.fillStyle = rgba(pal[i % pal.length], 0.12);
      c.beginPath();
      c.arc(160 + i * 160, 224 + Math.sin(i * 1.7) * 90, 120 + (i % 3) * 30, 0, 6.2832);
      c.fill();
    }
  }

  const tx = img && img.naturalWidth ? 78 + 260 * 1.3 + 56 : 80;
  c.textBaseline = 'alphabetic';
  c.fillStyle = rgba(shade(pal[0], 0.5), 1);
  c.font = `700 26px ${FONT}`;
  c.fillText(info.title ? '♪  ĐANG PHÁT' : '♪  SÂN KHẤU', tx, 108);

  c.fillStyle = '#fff';
  c.shadowColor = rgba(pal[0], 0.9);
  c.shadowBlur = 18;
  if (info.title) {
    c.font = `800 46px ${FONT}`;
    const lines = wrap(c, info.title, W - tx - 60, 2);
    lines.forEach((ln, i) => c.fillText(ln, tx, 170 + i * 56));
  } else {
    c.font = `800 52px ${FONT}`;
    c.fillText('Listen Together', tx, 178);
  }
  c.shadowBlur = 0;
  c.fillStyle = 'rgba(255,255,255,0.72)';
  c.font = `500 28px ${FONT}`;
  c.fillText(
    info.title
      ? info.artist || 'Listen Together'
      : 'Thêm nhạc để bắt đầu buổi diễn',
    tx,
    info.title ? 300 : 232
  );
  if (info.total > 0) {
    c.fillStyle = 'rgba(255,255,255,0.5)';
    c.font = `600 22px ${FONT}`;
    c.fillText(`Bài ${info.index + 1} / ${info.total}`, tx, 340);
  }
}

function wrap(c: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (c.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    } else cur = next;
  }
  const rest = words.slice(lines.join(' ').split(/\s+/).filter(Boolean).length).join(' ') || cur;
  let last = lines.length === maxLines - 1 ? rest : cur;
  while (last.length > 1 && c.measureText(last).width > maxW) last = last.slice(0, -2) + '…';
  lines.push(last);
  return lines.slice(0, maxLines);
}

/** One repeat of the scrolling title strip. Returns the canvas (width = one repeat). */
export function drawMarquee(canvas: HTMLCanvasElement, text: string, pal: RGB[]) {
  const H = 128;
  const label = (text || 'Listen Together').slice(0, 140);
  const c = canvas.getContext('2d')!;
  c.font = `800 74px ${FONT}`;
  const sep = '   ✦   ';
  const unit = label + sep;
  const w = Math.min(8192, Math.max(256, Math.ceil(c.measureText(unit).width)));
  canvas.width = w;
  canvas.height = H;
  c.clearRect(0, 0, w, H);
  c.fillStyle = 'rgba(0,0,0,0.5)';
  c.fillRect(0, 0, w, H);
  c.font = `800 74px ${FONT}`;
  c.textBaseline = 'middle';
  c.shadowColor = rgba(pal[0], 1);
  c.shadowBlur = 22;
  const g = c.createLinearGradient(0, 20, 0, 108);
  g.addColorStop(0, '#fff');
  g.addColorStop(1, rgba(mixRgb(pal[0], [255, 255, 255], 0.55), 1));
  c.fillStyle = g;
  c.fillText(label, 0, 68);
  c.shadowBlur = 12;
  c.fillStyle = rgba(pal[1] ?? pal[0], 1);
  c.fillText(sep, c.measureText(label).width, 68);
  return w;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = Array.from(parts[0])[0] ?? '?';
  const last = parts.length > 1 ? (Array.from(parts[parts.length - 1])[0] ?? '') : '';
  return (first + last).toUpperCase();
}

/** Floating avatar badge (circle with initials + name pill). */
export function drawBadge(canvas: HTMLCanvasElement, name: string, color: RGB, you: boolean) {
  const W = 256;
  const H = 320;
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.clearRect(0, 0, W, H);
  const cx = W / 2;
  const cy = 112;
  const R = 88;
  c.shadowColor = rgba(color, 0.95);
  c.shadowBlur = you ? 40 : 24;
  const g = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  g.addColorStop(0, rgba(shade(color, 0.25), 1));
  g.addColorStop(1, rgba(shade(color, -0.45), 1));
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, R, 0, 6.2832);
  c.fill();
  c.shadowBlur = 0;
  c.lineWidth = you ? 9 : 6;
  c.strokeStyle = 'rgba(255,255,255,0.92)';
  c.stroke();
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `800 ${you ? 84 : 78}px ${FONT}`;
  c.fillText(initials(name), cx, cy + 4);

  const label = you ? `Bạn · ${name}` : name;
  c.font = `700 32px ${FONT}`;
  let txt = label;
  while (txt.length > 3 && c.measureText(txt).width > W - 56) txt = txt.slice(0, -2) + '…';
  const pw = c.measureText(txt).width + 36;
  c.fillStyle = 'rgba(8,8,16,0.78)';
  c.beginPath();
  c.roundRect(cx - pw / 2, 228, pw, 52, 26);
  c.fill();
  c.strokeStyle = rgba(color, 0.9);
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = '#fff';
  c.fillText(txt, cx, 255);
}

/** Soft round sprite used for flares and haze. */
export function softSprite(kind: 'glow' | 'smoke', size = 128): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const h = size / 2;
  if (kind === 'glow') {
    const rg = g.createRadialGradient(h, h, 0, h, h, h);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.18, 'rgba(255,255,255,0.55)');
    rg.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, size, size);
  } else {
    // A few overlapping blobs for an irregular puff.
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 9; i++) {
      const x = h + (rnd() - 0.5) * size * 0.4;
      const y = h + (rnd() - 0.5) * size * 0.4;
      const r = size * (0.16 + rnd() * 0.2);
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(255,255,255,0.35)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, size, size);
    }
    // Fade the borders to avoid square edges.
    g.globalCompositeOperation = 'destination-in';
    const m = g.createRadialGradient(h, h, size * 0.1, h, h, h);
    m.addColorStop(0, 'rgba(0,0,0,1)');
    m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m;
    g.fillRect(0, 0, size, size);
  }
  return c;
}
