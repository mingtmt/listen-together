import { useMemo } from 'react';
import { unlockAudio } from '@/core/audio/unlock';
import * as actions from '@/core/player/actions';
import { useCanControl } from '@/core/player/permissions';
import { thumbnailUrl } from '@/services/youtubeService';
import { useLibraryStore } from '@/stores/useLibraryStore';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { useRoomStore } from '@/stores/useRoomStore';
import type { QueueItem } from '@/types';

/**
 * Everything a now-playing bar / player UI needs. Works the same in a room
 * (socket-synced) and with the local queue (outside a room). Control actions
 * are no-ops when `canControl` is false (room listeners): disable the buttons.
 */
export function usePlayerControls() {
  const playlist = useRoomStore((s) => s.playlist);
  const currentIdx = useRoomStore((s) => s.currentIdx);
  const isPlaying = useRoomStore((s) => s.isPlaying);
  const volume = useRoomStore((s) => s.volume);
  const muted = useRoomStore((s) => s.isMuted);
  const loopMode = useRoomStore((s) => s.loopMode);
  const isShuffle = useRoomStore((s) => s.isShuffle);
  const isInRoom = useRoomStore((s) => s.isInRoom);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const libraryTracks = useLibraryStore((s) => s.tracks);
  const canControl = useCanControl();
  const trackError = usePlayerStore((s) => s.trackError);
  const audioBlocked = usePlayerStore((s) => s.audioBlocked);

  const queue = useMemo<QueueItem[]>(() => {
    const byVideo = new Map(libraryTracks.map((t) => [t.videoId, t]));
    return playlist.map((v) => {
      const track = byVideo.get(v.id) ?? null;
      return {
        id: v.id,
        title: track?.customTitle?.trim() || v.title,
        artist: track?.artist || track?.author || '',
        thumbnail: track?.thumbnail || thumbnailUrl(v.id),
        track,
      };
    });
  }, [playlist, libraryTracks]);

  return {
    /** Current queue item (with library metadata when known), or null. */
    nowPlaying: queue[currentIdx] ?? null,
    queue,
    currentIdx,
    isPlaying,
    /** 0..100 */
    progress: duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0,
    /** Seconds, updated ~4 times per second. */
    currentTime,
    duration,
    /** 0..100 */
    volume,
    muted,
    loopMode,
    isShuffle,
    isInRoom,
    /** False for room listeners: control actions below do nothing. */
    canControl,
    /** Vietnamese message when the current track failed to load (auto-skips shortly after), else null. */
    trackError: trackError?.message ?? null,
    /** Autoplay blocked: show a prompt that calls `unlockAudio` (see also useAudioUnlock). */
    audioBlocked,
    unlockAudio,

    togglePlay: actions.togglePlay,
    next: actions.next,
    prev: actions.prev,
    seek: actions.seek,
    seekPercent: actions.seekPercent,
    forward10: () => actions.seekBy(10),
    rewind10: () => actions.seekBy(-10),
    /** Local (always allowed). 0..100 */
    setVolume: actions.setVolume,
    toggleMute: actions.toggleMute,
    toggleLoop: actions.toggleLoop,
    toggleShuffle: actions.toggleShuffle,
    playIndex: actions.playIndex,
    removeIndex: actions.removeIndex,
    clearQueue: actions.clearQueue,
    /** Replaces the queue with these library tracks (local queue or, for the owner, the room). */
    playTracks: actions.playTracks,
    /** Appends library tracks to the queue. */
    addTracks: actions.addTracks,
  };
}
