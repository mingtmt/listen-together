import { useEffect } from 'react';
import { audioEngine, audioPlayer } from '@/core/audio/audioEngine';
import { socket } from '@/core/socket';
import { installGestureUnlock } from '@/core/audio/unlock';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { handleEnded, skipFailedTrack } from './actions';
import { canControlNow } from './permissions';
import { playerRef } from './playerRef';
import { useRoomSocket } from './useRoomSocket';

const PROGRESS_INTERVAL_MS = 250;
const SKIP_DELAY_MS = 2500;

const room = () => useRoomStore.getState();

/** Applies the pending room seek target once the track can be seeked. */
function applyTargetTime() {
  const { targetTime, isPlaying, setTargetTime } = room();
  if (targetTime > 0) {
    audioPlayer.seekTo(targetTime, true);
    if (isPlaying) audioPlayer.playVideo();
    setTargetTime(0);
  }
}

/**
 * The ONE global audio player (an HTMLAudioElement + Web Audio graph, see
 * core/audio). Mounted once at the app root, outside the themes, so switching
 * theme or page never interrupts playback. It renders nothing, keeps the room
 * sync behaviour of the old YouTube player through the `playerRef` adapter and
 * publishes progress to usePlayerStore (~4Hz).
 */
export default function PlayerEngine() {
  const playlist = useRoomStore((s) => s.playlist);
  const currentIdx = useRoomStore((s) => s.currentIdx);
  const targetTime = useRoomStore((s) => s.targetTime);
  const isPlaying = useRoomStore((s) => s.isPlaying);
  const volume = useRoomStore((s) => s.volume);
  const isMuted = useRoomStore((s) => s.isMuted);

  useRoomSocket();

  const currentVideoId = playlist[currentIdx]?.id;
  const hasVideo = playlist.length > 0;

  // Autoplay policy: first gesture anywhere unlocks blocked audio.
  useEffect(() => installGestureUnlock(), []);

  // Player adapter for room sync / actions.
  useEffect(() => {
    if (!hasVideo) {
      playerRef.current = null;
      return;
    }
    playerRef.current = audioPlayer;
    return () => {
      playerRef.current = null;
    };
  }, [hasVideo]);

  // Track changes swap the audio source.
  useEffect(() => {
    if (currentVideoId) audioEngine.load(currentVideoId);
    else audioEngine.unload();
  }, [currentVideoId]);

  // Element events -> store / room sync (equivalent of the YT callbacks).
  useEffect(() => {
    let failures = 0;
    let skipTimer: ReturnType<typeof setTimeout> | undefined;
    const clearSkip = () => {
      clearTimeout(skipTimer);
      skipTimer = undefined;
    };

    const off = audioEngine.subscribe({
      onReady: () => {
        audioPlayer.setVolume(room().isMuted ? 0 : room().volume);
        applyTargetTime();
        if (room().isPlaying) audioPlayer.playVideo();
        else audioPlayer.pauseVideo();
      },
      onPlay: () => {
        failures = 0;
        clearSkip();
        room().setIsPlaying(true);
      },
      onPause: () => room().setIsPlaying(false),
      onEnd: handleEnded,
      onStateChange: (code) => {
        if ((code === 1 || code === 3) && room().targetTime > 0) {
          if (!audioEngine.isReady()) return; // applied by onReady
          audioPlayer.seekTo(room().targetTime, true);
          if (!room().isPlaying) audioPlayer.pauseVideo();
          room().setTargetTime(0);
        }
      },
      onError: ({ videoId }) => {
        const canSkip = canControlNow();
        usePlayerStore.getState().setTrackError({
          videoId,
          message: canSkip
            ? 'Không phát được bài này. Đang chuyển sang bài tiếp theo...'
            : 'Không phát được bài này. Chờ chủ phòng chuyển bài.',
        });
        clearSkip();
        skipTimer = setTimeout(() => {
          if (audioEngine.currentVideoId !== videoId) return;
          if (!canControlNow()) return;
          failures += 1;
          if (failures >= Math.max(room().playlist.length, 1)) {
            // Every track failed: stop instead of cycling forever.
            usePlayerStore.getState().setTrackError({
              videoId,
              message: 'Không phát được bài nào trong hàng chờ.',
            });
            failures = 0;
            if (room().isInRoom) {
              socket.emit('pause', { roomId: room().roomId });
            } else {
              room().setIsPlaying(false);
            }
            return;
          }
          skipFailedTrack();
        }, SKIP_DELAY_MS);
      },
    });
    return () => {
      off();
      clearSkip();
    };
  }, []);

  // Pending seek target from a room sync (the track may already be loaded).
  useEffect(() => {
    if (targetTime > 0 && audioEngine.isReady()) {
      const state = audioPlayer.getPlayerState();
      if (state === 1 || state === 2) applyTargetTime();
    }
  }, [targetTime, isPlaying, currentVideoId]);

  useEffect(() => {
    if (!playerRef.current) return;
    if (isPlaying) audioPlayer.playVideo();
    else audioPlayer.pauseVideo();
  }, [isPlaying]);

  useEffect(() => {
    audioPlayer.setVolume(isMuted ? 0 : volume);
  }, [volume, isMuted]);

  useEffect(() => {
    if (!hasVideo) {
      usePlayerStore.getState().setProgress(0, 0);
      return;
    }
    const interval = setInterval(() => {
      usePlayerStore
        .getState()
        .setProgress(
          audioPlayer.getCurrentTime(),
          audioPlayer.getDuration() || 0
        );
    }, PROGRESS_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [hasVideo]);

  return null;
}
