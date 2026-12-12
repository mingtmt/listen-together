import type { PlayerAdapter } from '@/core/audio/audioEngine';

/**
 * The player used by room sync and actions: an adapter exposing the subset of
 * the YouTube player API (playVideo, pauseVideo, seekTo, getCurrentTime,
 * getDuration, getPlayerState, setVolume) on top of the global audio element.
 * Set by PlayerEngine while the queue is not empty.
 */
export const playerRef: { current: PlayerAdapter | null } = { current: null };
