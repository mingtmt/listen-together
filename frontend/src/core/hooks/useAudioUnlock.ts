import { unlockAudio } from '@/core/audio/unlock';
import { usePlayerStore } from '@/stores/usePlayerStore';

/**
 * Browser autoplay policy. `audioBlocked` is true when the room is playing but
 * the browser refuses to output sound until the user interacts: show a prompt
 * ("Bấm để bật âm thanh") that calls `unlockAudio()` from its click handler.
 * (Any click/key/touch anywhere also unlocks automatically.)
 */
export function useAudioUnlock() {
  const audioBlocked = usePlayerStore((s) => s.audioBlocked);
  return { audioBlocked, unlockAudio };
}
