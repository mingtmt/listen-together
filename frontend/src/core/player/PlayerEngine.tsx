import { useEffect } from 'react';
import YouTube from 'react-youtube';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { handleEnded } from './actions';
import { playerRef } from './playerRef';
import { useRoomSocket } from './useRoomSocket';

const PROGRESS_INTERVAL_MS = 250;

/**
 * The ONE global (hidden) YouTube player. Mounted once at the app root, outside
 * the themes, so switching theme or page never interrupts playback. It also
 * publishes progress to usePlayerStore (~4Hz).
 */
export default function PlayerEngine() {
  const playlist = useRoomStore((s) => s.playlist);
  const currentIdx = useRoomStore((s) => s.currentIdx);
  const targetTime = useRoomStore((s) => s.targetTime);
  const setTargetTime = useRoomStore((s) => s.setTargetTime);
  const isPlaying = useRoomStore((s) => s.isPlaying);
  const setIsPlaying = useRoomStore((s) => s.setIsPlaying);
  const volume = useRoomStore((s) => s.volume);
  const isMuted = useRoomStore((s) => s.isMuted);

  useRoomSocket();

  const currentVideoId = playlist[currentIdx]?.id;
  const hasVideo = playlist.length > 0;

  useEffect(() => {
    if (
      targetTime > 0 &&
      playerRef.current &&
      typeof playerRef.current.getPlayerState === 'function'
    ) {
      const state = playerRef.current.getPlayerState();

      if (state === 1 || state === 2) {
        playerRef.current.seekTo(targetTime, true);
        if (isPlaying) playerRef.current.playVideo();
        setTargetTime(0);
      }
    }
  }, [targetTime, isPlaying, setTargetTime]);

  useEffect(() => {
    if (playerRef.current) {
      if (isPlaying) playerRef.current.playVideo();
      else playerRef.current.pauseVideo();
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!hasVideo) {
      playerRef.current = null;
      usePlayerStore.getState().setProgress(0, 0);
      return;
    }
    const interval = setInterval(() => {
      const player = playerRef.current;
      if (player && typeof player.getCurrentTime === 'function') {
        usePlayerStore
          .getState()
          .setProgress(player.getCurrentTime(), player.getDuration() || 0);
      }
    }, PROGRESS_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [hasVideo]);

  if (!hasVideo) return null;

  return (
    <div
      aria-hidden
      className='fixed -left-[9999px] opacity-0 pointer-events-none'
    >
      <YouTube
        key={currentVideoId}
        videoId={currentVideoId}
        opts={{
          height: '10',
          width: '10',
          playerVars: {
            autoplay: 1,
            enablejsapi: 1,
            origin: window.location.origin,
            host: 'https://www.youtube.com',
          },
        }}
        onEnd={handleEnded}
        onReady={(e) => {
          playerRef.current = e.target;
          e.target.setVolume(isMuted ? 0 : volume);

          if (!isPlaying) {
            e.target.pauseVideo();
          }
        }}
        onStateChange={(e) => {
          if ((e.data === 1 || e.data === 3) && targetTime > 0) {
            e.target.seekTo(targetTime, true);

            if (!isPlaying) {
              e.target.pauseVideo();
            }

            setTargetTime(0);
          }
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
    </div>
  );
}
