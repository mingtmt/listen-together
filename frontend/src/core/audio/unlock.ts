import { socket } from '@/core/socket';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { audioEngine } from './audioEngine';

/**
 * Browsers block audio until the user interacts with the page (e.g. a listener
 * joining a room that is already playing). `unlockAudio` must be called from a
 * user gesture: it resumes the AudioContext, starts playback if the room is
 * playing and re-syncs the position with the room.
 */
export async function unlockAudio() {
  const ok = await audioEngine.unlock();
  if (!ok) return false;
  const { isInRoom, roomId, isPlaying } = useRoomStore.getState();
  // The element was not playing while blocked: ask another member for the
  // current time (applySyncState -> targetTime -> PlayerEngine seeks).
  if (isInRoom && isPlaying && socket.connected) {
    socket.emit('requestSync', roomId);
  }
  return true;
}

/**
 * While audio is blocked, the first click / key / touch anywhere unlocks it
 * automatically. Also records that the user interacted (lets the audio graph be
 * created lazily). Returns a cleanup function.
 */
export function installGestureUnlock() {
  const events = ['pointerup', 'click', 'keydown', 'touchend'] as const;
  const onGesture = () => {
    audioEngine.markActivated();
    if (usePlayerStore.getState().audioBlocked) void unlockAudio();
  };
  events.forEach((e) =>
    window.addEventListener(e, onGesture, { capture: true, passive: true })
  );
  return () =>
    events.forEach((e) =>
      window.removeEventListener(e, onGesture, { capture: true })
    );
}
