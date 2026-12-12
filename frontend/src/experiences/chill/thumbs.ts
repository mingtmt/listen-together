import { WALLPAPER_FACTORIES } from './wallpapers';
import { WALLPAPERS } from './catalogue';
import { hashString } from '../shared/seed';
import { SILENT_AUDIO } from './draw';

const cache = new Map<string, string>();
const listeners = new Set<() => void>();
let started = false;

/** Renders a small still of every wallpaper (once, lazily, off the critical path). */
export function ensureThumbnails() {
  if (started) return;
  started = true;
  const queue = WALLPAPERS.map((w) => w.id);
  const next = () => {
    const id = queue.shift();
    if (!id) return;
    try {
      const factory = WALLPAPER_FACTORIES[id];
      const c = document.createElement('canvas');
      c.width = 240;
      c.height = 135;
      const ctx = c.getContext('2d');
      if (factory && ctx) {
        const rt = factory(hashString(id));
        rt.resize(c.width, c.height);
        let t = 0;
        // Warm up so particles / drops are spread out.
        for (let i = 0; i < 70; i++) {
          t += 0.05;
          rt.draw(ctx, {
            t,
            dt: 0.05,
            energy: 0,
            beat: 0,
            playing: false,
            motion: 1,
            audio: SILENT_AUDIO,
          });
        }
        cache.set(id, c.toDataURL('image/jpeg', 0.82));
        listeners.forEach((l) => l());
      }
    } catch {
      /* keep the gradient placeholder */
    }
    setTimeout(next, 30);
  };
  setTimeout(next, 120);
}

export function subscribeThumbnails(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export const getThumbnail = (id: string) => cache.get(id);
export const thumbnailVersion = () => cache.size;
