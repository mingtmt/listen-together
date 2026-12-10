import type { Playlist, PlaylistInput } from '@/types';
import axiosClient from '@/api/axiosClient';

export interface PlaylistService {
  list(userName: string): Promise<Playlist[]>;
  create(userName: string, input: PlaylistInput): Promise<Playlist>;
  /** `trackIds` in the patch replaces the whole ordered list (add/remove/reorder). */
  update(
    userName: string,
    id: string,
    patch: Partial<
      Pick<Playlist, 'name' | 'description' | 'cover' | 'trackIds'>
    >
  ): Promise<Playlist>;
  remove(userName: string, id: string): Promise<void>;
  /** Playlists after a library track was deleted (the server drops it from all). */
  purgeTrack(userName: string, trackId: string): Promise<Playlist[]>;
}

const path = (id: string) => `/playlists/${encodeURIComponent(id)}`;

/** REST implementation; the server knows the user from the session token. */
const restPlaylistService: PlaylistService = {
  list: () => axiosClient.get<Playlist[], Playlist[]>('/playlists'),

  create: (_userName, input) =>
    axiosClient.post<Playlist, Playlist>('/playlists', input),

  update: (_userName, id, patch) =>
    axiosClient.patch<Playlist, Playlist>(path(id), patch),

  async remove(_userName, id) {
    await axiosClient.delete(path(id));
  },

  // Deleting a library track already removes it from playlists server-side.
  purgeTrack: (userName) => restPlaylistService.list(userName),
};

export const playlistService: PlaylistService = restPlaylistService;
