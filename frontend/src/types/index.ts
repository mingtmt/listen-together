/* ---------- Backend / room ---------- */

export interface BackendResponse<T> {
  message: string;
  data: T;
}

/** A queue entry as the backend stores it (`id` is the YouTube video id). */
export interface VideoItem {
  id: string;
  title: string;
}

export type LoopMode = 'none' | 'all' | 'one';

export interface CreateRoomPayload {
  name: string;
}

export interface RoomData {
  _id: string;
  roomId: string;
  name: string;
  playlist: VideoItem[];
  currentIdx: number;
  isPlaying: boolean;
  loopMode: LoopMode;
  isShuffle: boolean;
  /** Name of the user who created the room (only they control playback). */
  ownerName?: string | null;
  createdAt: string;
}

/* ---------- Auth ---------- */

export interface User {
  /** Display name, exactly as typed on first registration. */
  name: string;
  createdAt: string;
  /** Saved on the server, follows the user across devices. */
  preferences?: UserPreferences;
}

export interface UserPreferences {
  themeId?: string;
}

/* ---------- Library ---------- */

export interface TrackMetadata {
  customTitle?: string;
  artist?: string;
  tags?: string[];
  mood?: string;
  note?: string;
  favorite?: boolean;
}

export interface LibraryTrack extends TrackMetadata {
  /** uuid */
  id: string;
  videoId: string;
  /** Title from YouTube (noembed). Use `customTitle || title` to display. */
  title: string;
  /** Channel name from YouTube. */
  author: string;
  thumbnail: string;
  tags: string[];
  favorite: boolean;
  addedAt: string;
}

/** Result of parsing a pasted link, before it is saved. */
export interface TrackPreview {
  videoId: string;
  title: string;
  author: string;
  thumbnail: string;
  /** Existing library track with the same videoId, if any. */
  duplicate: LibraryTrack | null;
}

export interface LibraryFilter {
  text?: string;
  tag?: string;
  mood?: string;
  favoriteOnly?: boolean;
}

/* ---------- Playlists ---------- */

export interface PlaylistCover {
  color: string;
  emoji: string;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  cover?: PlaylistCover;
  /** Ordered ids of LibraryTrack.id. */
  trackIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PlaylistInput {
  name: string;
  description?: string;
  cover?: PlaylistCover;
}

/* ---------- Room experience (client-side only) ---------- */

export type RoomMode = 'classic' | 'stage' | 'chill';

export interface ChillSettings {
  wallpaperId: string;
  /** sfx id -> volume (0..1). Missing or 0 means off. */
  sfx: Record<string, number>;
}

export interface StageSettings {
  /** 0..1 */
  fxIntensity: number;
}

/* ---------- Player view models ---------- */

/** One entry of the active queue, enriched with library metadata when known. */
export interface QueueItem {
  /** YouTube video id. */
  id: string;
  title: string;
  artist: string;
  thumbnail: string;
  /** Library track with the same videoId, if the current user has it. */
  track: LibraryTrack | null;
}

export interface BeatSnapshot {
  /** Monotonic beat counter (resets to 0 when the track changes). */
  beat: number;
  /** Position inside the current beat, 0..1. */
  phase: number;
  bpm: number;
  /** Simulated loudness 0..1: peaks on the beat (strongest on downbeats), decays, 0 when paused. */
  energy: number;
  playing: boolean;
}
