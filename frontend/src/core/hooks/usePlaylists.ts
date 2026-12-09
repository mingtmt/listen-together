import { useLibraryStore } from '@/stores/useLibraryStore';
import { usePlaylistStore } from '@/stores/usePlaylistStore';
import type { LibraryTrack, PlaylistInput } from '@/types';

export function usePlaylists() {
  const playlists = usePlaylistStore((s) => s.playlists);
  const isLoading = usePlaylistStore((s) => s.isLoading);
  const store = usePlaylistStore.getState;
  const libraryTracks = useLibraryStore((s) => s.tracks);

  return {
    playlists,
    isLoading,

    getPlaylist: (id: string) => playlists.find((p) => p.id === id),

    /** Playlist tracks resolved from the library, in order (missing ones skipped). */
    tracksOf: (id: string): LibraryTrack[] => {
      const playlist = playlists.find((p) => p.id === id);
      if (!playlist) return [];
      const byId = new Map(libraryTracks.map((t) => [t.id, t]));
      return playlist.trackIds.flatMap((tid) => byId.get(tid) ?? []);
    },

    create: (input: PlaylistInput) => store().create(input),
    /** Patch name / description / cover. */
    update: (
      id: string,
      patch: Partial<Pick<PlaylistInput, 'name' | 'description' | 'cover'>>
    ) => store().update(id, patch),
    remove: (id: string) => store().remove(id),

    addTrack: (playlistId: string, trackId: string) =>
      store().addTrack(playlistId, trackId),
    removeTrack: (playlistId: string, trackId: string) =>
      store().removeTrack(playlistId, trackId),
    /** Moves the track at index `from` to index `to`. */
    moveTrack: (playlistId: string, from: number, to: number) =>
      store().moveTrack(playlistId, from, to),
  };
}
