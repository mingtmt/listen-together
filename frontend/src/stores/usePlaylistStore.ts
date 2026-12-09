import { create } from 'zustand';
import { ServiceError } from '@/services/errors';
import { playlistService } from '@/services/playlistService';
import type { Playlist, PlaylistInput } from '@/types';

type PlaylistPatch = Parameters<typeof playlistService.update>[2];

interface PlaylistState {
  userName: string | null;
  playlists: Playlist[];
  isLoading: boolean;
  load: (userName: string | null) => Promise<void>;
  create: (input: PlaylistInput) => Promise<Playlist>;
  update: (id: string, patch: PlaylistPatch) => Promise<Playlist>;
  remove: (id: string) => Promise<void>;
  /** Appends a library track (ignored when already in the playlist). */
  addTrack: (playlistId: string, trackId: string) => Promise<void>;
  removeTrack: (playlistId: string, trackId: string) => Promise<void>;
  /** Moves the track at index `from` to index `to`. */
  moveTrack: (playlistId: string, from: number, to: number) => Promise<void>;
  /** Drops a deleted library track from all playlists (called by the library store). */
  purgeTrack: (trackId: string) => Promise<void>;
}

export const usePlaylistStore = create<PlaylistState>((set, get) => {
  const requireUser = () => {
    const { userName } = get();
    if (!userName) {
      throw new ServiceError('NOT_AUTHENTICATED', 'Bạn chưa đăng nhập');
    }
    return userName;
  };

  const find = (id: string) => {
    const playlist = get().playlists.find((p) => p.id === id);
    if (!playlist)
      throw new ServiceError('NOT_FOUND', 'Không tìm thấy playlist');
    return playlist;
  };

  const update: PlaylistState['update'] = async (id, patch) => {
    const updated = await playlistService.update(requireUser(), id, patch);
    set((s) => ({
      playlists: s.playlists.map((p) => (p.id === id ? updated : p)),
    }));
    return updated;
  };

  return {
    userName: null,
    playlists: [],
    isLoading: false,

    load: async (userName) => {
      set({ userName, playlists: [], isLoading: !!userName });
      if (!userName) return;
      const playlists = await playlistService.list(userName);
      if (get().userName === userName) set({ playlists, isLoading: false });
    },

    create: async (input) => {
      const playlist = await playlistService.create(requireUser(), input);
      set((s) => ({ playlists: [playlist, ...s.playlists] }));
      return playlist;
    },

    update,

    remove: async (id) => {
      await playlistService.remove(requireUser(), id);
      set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) }));
    },

    addTrack: async (playlistId, trackId) => {
      const { trackIds } = find(playlistId);
      if (trackIds.includes(trackId)) return;
      await update(playlistId, { trackIds: [...trackIds, trackId] });
    },

    removeTrack: async (playlistId, trackId) => {
      const { trackIds } = find(playlistId);
      await update(playlistId, {
        trackIds: trackIds.filter((id) => id !== trackId),
      });
    },

    moveTrack: async (playlistId, from, to) => {
      const trackIds = [...find(playlistId).trackIds];
      if (from < 0 || from >= trackIds.length) return;
      const clamped = Math.min(Math.max(to, 0), trackIds.length - 1);
      const [moved] = trackIds.splice(from, 1);
      trackIds.splice(clamped, 0, moved);
      await update(playlistId, { trackIds });
    },

    purgeTrack: async (trackId) => {
      const playlists = await playlistService.purgeTrack(
        requireUser(),
        trackId
      );
      set({ playlists });
    },
  };
});
