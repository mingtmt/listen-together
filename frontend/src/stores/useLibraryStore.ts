import { create } from 'zustand';
import { ServiceError } from '@/services/errors';
import { libraryService, type NewTrack } from '@/services/libraryService';
import type { LibraryTrack } from '@/types';
import { usePlaylistStore } from './usePlaylistStore';

type TrackPatch = Parameters<typeof libraryService.update>[2];

interface LibraryState {
  userName: string | null;
  tracks: LibraryTrack[];
  isLoading: boolean;
  /** Loads (or clears, with null) the library of a user. Called by SessionSync. */
  load: (userName: string | null) => Promise<void>;
  add: (input: NewTrack) => Promise<LibraryTrack>;
  update: (id: string, patch: TrackPatch) => Promise<LibraryTrack>;
  remove: (id: string) => Promise<void>;
}

export const useLibraryStore = create<LibraryState>((set, get) => {
  const requireUser = () => {
    const { userName } = get();
    if (!userName) {
      throw new ServiceError('NOT_AUTHENTICATED', 'Bạn chưa đăng nhập');
    }
    return userName;
  };

  return {
    userName: null,
    tracks: [],
    isLoading: false,

    load: async (userName) => {
      set({ userName, tracks: [], isLoading: !!userName });
      if (!userName) return;
      const tracks = await libraryService.list(userName);
      if (get().userName === userName) set({ tracks, isLoading: false });
    },

    add: async (input) => {
      const track = await libraryService.add(requireUser(), input);
      set((s) => ({ tracks: [track, ...s.tracks] }));
      return track;
    },

    update: async (id, patch) => {
      const track = await libraryService.update(requireUser(), id, patch);
      set((s) => ({ tracks: s.tracks.map((t) => (t.id === id ? track : t)) }));
      return track;
    },

    remove: async (id) => {
      await libraryService.remove(requireUser(), id);
      set((s) => ({ tracks: s.tracks.filter((t) => t.id !== id) }));
      await usePlaylistStore.getState().purgeTrack(id);
    },
  };
});
