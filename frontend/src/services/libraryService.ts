import type { LibraryTrack, TrackMetadata } from '@/types';
import { ServiceError } from './errors';
import { readJson, userKey, writeJson } from './storage';

export interface NewTrack extends TrackMetadata {
  videoId: string;
  title: string;
  author: string;
  thumbnail: string;
}

/** Async per-user interface; the localStorage version can be replaced by REST. */
export interface LibraryService {
  list(userName: string): Promise<LibraryTrack[]>;
  /** Throws ServiceError DUPLICATE when the videoId already exists. */
  add(userName: string, input: NewTrack): Promise<LibraryTrack>;
  update(
    userName: string,
    id: string,
    patch: Partial<Omit<LibraryTrack, 'id' | 'videoId' | 'addedAt'>>
  ): Promise<LibraryTrack>;
  remove(userName: string, id: string): Promise<void>;
}

const read = (userName: string) =>
  readJson<LibraryTrack[]>(userKey(userName, 'library'), []);
const write = (userName: string, tracks: LibraryTrack[]) =>
  writeJson(userKey(userName, 'library'), tracks);

const cleanTags = (tags: string[] = []) => [
  ...new Set(tags.map((t) => t.trim()).filter(Boolean)),
];

const localLibraryService: LibraryService = {
  async list(userName) {
    return read(userName);
  },

  async add(userName, input) {
    const tracks = read(userName);
    if (tracks.some((t) => t.videoId === input.videoId)) {
      throw new ServiceError('DUPLICATE', 'Bài hát đã có trong thư viện');
    }
    const track: LibraryTrack = {
      ...input,
      id: crypto.randomUUID(),
      tags: cleanTags(input.tags),
      favorite: input.favorite ?? false,
      addedAt: new Date().toISOString(),
    };
    write(userName, [track, ...tracks]);
    return track;
  },

  async update(userName, id, patch) {
    const tracks = read(userName);
    const found = tracks.find((t) => t.id === id);
    if (!found) throw new ServiceError('NOT_FOUND', 'Không tìm thấy bài hát');
    const updated: LibraryTrack = {
      ...found,
      ...patch,
      tags: patch.tags ? cleanTags(patch.tags) : found.tags,
    };
    write(
      userName,
      tracks.map((t) => (t.id === id ? updated : t))
    );
    return updated;
  },

  async remove(userName, id) {
    write(
      userName,
      read(userName).filter((t) => t.id !== id)
    );
  },
};

export const libraryService: LibraryService = localLibraryService;
