import type { YouTubePlayer } from 'react-youtube';

/** The live YouTube iframe player (set by PlayerEngine, used by player actions). */
export const playerRef: { current: YouTubePlayer | null } = { current: null };
