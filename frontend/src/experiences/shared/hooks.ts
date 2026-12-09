import { useEffect, useState, useSyncExternalStore } from 'react';
import { useRoomStore } from '@/stores/useRoomStore';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/** Live `prefers-reduced-motion`. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(REDUCED_QUERY);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false
  );
}

export function prefersReducedMotion() {
  return window.matchMedia(REDUCED_QUERY).matches;
}

/** Touch / small screens: lower the rendering budget. */
export function isLowPower(): boolean {
  return (
    window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 720
  );
}

/** True when the tab is visible. */
export function useDocumentVisible(): boolean {
  return useSyncExternalStore(
    (cb) => {
      document.addEventListener('visibilitychange', cb);
      return () => document.removeEventListener('visibilitychange', cb);
    },
    () => !document.hidden,
    () => true
  );
}

/** True while the element intersects the viewport. */
export function useInView(ref: React.RefObject<Element | null>): boolean {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries[entries.length - 1].isIntersecting),
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

/** Is a track currently playing in the (room or local) queue? */
export function useIsPlaying(): boolean {
  return useRoomStore((s) => s.isPlaying && s.playlist.length > 0);
}

/** Id of the current video (changes on every track change). */
export function useCurrentTrackId(): string {
  return useRoomStore((s) => s.playlist[s.currentIdx]?.id ?? '');
}
