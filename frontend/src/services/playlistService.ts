import type { Playlist, PlaylistInput } from '@/types';
import { ServiceError } from './errors';
import { readJson, userKey, writeJson } from './storage';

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
  /** Removes a deleted library track from every playlist. */
  purgeTrack(userName: string, trackId: string): Promise<Playlist[]>;
}

const read = (userName: string) =>
  readJson<Playlist[]>(userKey(userName, 'playlists'), []);
const write = (userName: string, playlists: Playlist[]) =>
  writeJson(userKey(userName, 'playlists'), playlists);

const localPlaylistService: PlaylistService = {
  async list(userName) {
    return read(userName);
  },

  async create(userName, input) {
    const now = new Date().toISOString();
    const playlist: Playlist = {
      id: crypto.randomUUID(),
      name: input.name.trim() || 'Playlist mới',
      description: input.description?.trim() || undefined,
      cover: input.cover,
      trackIds: [],
      createdAt: now,
      updatedAt: now,
    };
    write(userName, [playlist, ...read(userName)]);
    return playlist;
  },

  async update(userName, id, patch) {
    const playlists = read(userName);
    const found = playlists.find((p) => p.id === id);
    if (!found) throw new ServiceError('NOT_FOUND', 'Không tìm thấy playlist');
    const updated: Playlist = {
      ...found,
      ...patch,
      name: patch.name?.trim() || found.name,
      updatedAt: new Date().toISOString(),
    };
    write(
      userName,
      playlists.map((p) => (p.id === id ? updated : p))
    );
    return updated;
  },

  async remove(userName, id) {
    write(
      userName,
      read(userName).filter((p) => p.id !== id)
    );
  },

  async purgeTrack(userName, trackId) {
    const playlists = read(userName).map((p) =>
      p.trackIds.includes(trackId)
        ? { ...p, trackIds: p.trackIds.filter((t) => t !== trackId) }
        : p
    );
    write(userName, playlists);
    return playlists;
  },
};

export const playlistService: PlaylistService = localPlaylistService;
