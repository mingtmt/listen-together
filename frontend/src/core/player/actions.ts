import { socket } from '@/core/socket';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { useRoomStore } from '@/stores/useRoomStore';
import type { LibraryTrack, LoopMode, VideoItem } from '@/types';
import { canControlNow } from './permissions';
import { playerRef } from './playerRef';

/**
 * Imperative player actions. In a room they emit socket events (the server
 * echoes the state back); outside a room they update the local store.
 * Control actions are no-ops for listeners (see canControlNow); volume/mute
 * are always local.
 */

const room = () => useRoomStore.getState();

const LOOP_MODES: LoopMode[] = ['none', 'all', 'one'];
const ADD_DELAY_MS = 80;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const toVideoItem = (t: LibraryTrack): VideoItem => ({
  id: t.videoId,
  title: t.customTitle?.trim() || t.title,
});

function getNextIndex() {
  const { isShuffle, playlist, currentIdx, loopMode } = room();
  if (isShuffle) {
    let nextIdx;
    do {
      nextIdx = Math.floor(Math.random() * playlist.length);
    } while (nextIdx === currentIdx && playlist.length > 1);
    return nextIdx;
  }
  if (currentIdx < playlist.length - 1) return currentIdx + 1;
  if (loopMode === 'all') return 0;
  return null;
}

/** Goes to the next track (or pauses at the end). Not permission-gated: used when a track ends. */
function advance() {
  const { isInRoom, roomId } = room();
  const nextIdx = getNextIndex();
  if (nextIdx !== null) {
    if (isInRoom) {
      socket.emit('changeVideo', { roomId, index: nextIdx });
    } else {
      room().setCurrentIdx(nextIdx);
      room().setIsPlaying(true);
    }
  } else if (isInRoom) {
    socket.emit('pause', { roomId });
  } else {
    room().setIsPlaying(false);
  }
}

/** Wired to the player's end event. */
export function handleEnded() {
  if (room().loopMode === 'one' && playerRef.current) {
    playerRef.current.seekTo(0, true);
    playerRef.current.playVideo();
  } else {
    advance();
  }
}

/** Skips a track that failed to load (caller checks permission). Goes to the next track or pauses at the end. */
export function skipFailedTrack() {
  advance();
}

export function togglePlay() {
  if (!canControlNow() || !playerRef.current) return;
  const { isInRoom, roomId, currentIdx, isPlaying } = room();
  const nextIsPlaying = !isPlaying;
  if (isInRoom) {
    socket.emit(nextIsPlaying ? 'play' : 'pause', {
      roomId,
      index: currentIdx,
    });
  } else {
    if (nextIsPlaying) playerRef.current.playVideo();
    else playerRef.current.pauseVideo();
    room().setIsPlaying(nextIsPlaying);
  }
}

export function next() {
  if (canControlNow()) advance();
}

/** Restarts the track when > 3s in, otherwise goes to the previous one. */
export function prev() {
  if (!canControlNow()) return;
  const { currentIdx, playlist, loopMode } = room();
  if (usePlayerStore.getState().currentTime > 3) return seek(0);
  if (currentIdx > 0) return playIndex(currentIdx - 1);
  if (loopMode === 'all' && playlist.length > 1) {
    return playIndex(playlist.length - 1);
  }
  seek(0);
}

export function seek(seconds: number) {
  if (!canControlNow() || !playerRef.current) return;
  const time = Math.max(0, seconds);
  playerRef.current.seekTo(time, true);
  usePlayerStore.setState({ currentTime: time });
  if (room().isInRoom) socket.emit('seek', { roomId: room().roomId, time });
}

export function seekPercent(percent: number) {
  seek((percent / 100) * usePlayerStore.getState().duration);
}

export function seekBy(delta: number) {
  if (playerRef.current) seek(playerRef.current.getCurrentTime() + delta);
}

export function setVolume(volume: number) {
  room().setVolume(volume);
  playerRef.current?.setVolume(volume);
  if (volume > 0) room().setIsMuted(false);
}

export function toggleMute() {
  const mute = !room().isMuted;
  room().setIsMuted(mute);
  playerRef.current?.setVolume(mute ? 0 : room().volume);
}

export function toggleShuffle() {
  if (!canControlNow()) return;
  const { isInRoom, roomId, isShuffle } = room();
  if (isInRoom) {
    socket.emit('updateRoomSettings', { roomId, isShuffle: !isShuffle });
  } else {
    room().setIsShuffle(!isShuffle);
  }
}

export function toggleLoop() {
  if (!canControlNow()) return;
  const { isInRoom, roomId, loopMode } = room();
  const nextMode = LOOP_MODES[(LOOP_MODES.indexOf(loopMode) + 1) % 3];
  if (isInRoom)
    socket.emit('updateRoomSettings', { roomId, loopMode: nextMode });
  else room().setLoopMode(nextMode);
}

export function playIndex(index: number) {
  if (!canControlNow()) return;
  room().setCurrentIdx(index);
  room().setIsPlaying(true);
  if (room().isInRoom) {
    socket.emit('changeVideo', { roomId: room().roomId, index });
  }
}

export function removeIndex(index: number) {
  if (!canControlNow()) return;
  const { isInRoom, roomId, playlist, currentIdx } = room();
  if (isInRoom) {
    socket.emit('removeVideo', { roomId, index });
    return;
  }
  const rest = playlist.filter((_, i) => i !== index);
  room().setPlaylist(rest);
  if (index < currentIdx || currentIdx >= rest.length) {
    room().setCurrentIdx(
      Math.max(0, Math.min(currentIdx - 1, rest.length - 1))
    );
  }
  if (rest.length === 0) room().setIsPlaying(false);
}

export function clearQueue() {
  if (!canControlNow()) return;
  room().setPlaylist([]);
  room().setCurrentIdx(0);
  room().setIsPlaying(false);
  if (room().isInRoom) socket.emit('clearPlaylist', { roomId: room().roomId });
}

/** Replaces the queue with `tracks` (clear, then add one by one). Local mode starts playing. */
export async function playTracks(tracks: LibraryTrack[]) {
  if (!canControlNow() || tracks.length === 0) return;
  const { isInRoom, roomId } = room();
  if (!isInRoom) {
    room().setPlaylist(tracks.map(toVideoItem));
    room().setCurrentIdx(0);
    room().setIsPlaying(true);
    return;
  }
  socket.emit('clearPlaylist', { roomId });
  await wait(ADD_DELAY_MS);
  await addTracks(tracks);
}

/** Appends tracks to the queue. */
export async function addTracks(tracks: LibraryTrack[]) {
  if (!canControlNow()) return;
  const { isInRoom, roomId } = room();
  if (!isInRoom) {
    room().setPlaylist([...room().playlist, ...tracks.map(toVideoItem)]);
    return;
  }
  for (const track of tracks) {
    socket.emit('addVideo', { roomId, video: toVideoItem(track) });
    await wait(ADD_DELAY_MS);
  }
}
