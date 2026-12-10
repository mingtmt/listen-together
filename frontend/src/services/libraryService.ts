import type { LibraryTrack, TrackMetadata } from '@/types';
import axiosClient from '@/api/axiosClient';

export interface NewTrack extends TrackMetadata {
  videoId: string;
  title: string;
  author: string;
  thumbnail: string;
}

/** Per-user library, stored on the backend (MongoDB). */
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

/**
 * REST implementation. The server identifies the user from the session token,
 * so `userName` is unused; it stays in the signature for the stores.
 */
const restLibraryService: LibraryService = {
  list: () => axiosClient.get<LibraryTrack[], LibraryTrack[]>('/library'),

  add: (_userName, input) =>
    axiosClient.post<LibraryTrack, LibraryTrack>('/library', input),

  update: (_userName, id, patch) =>
    axiosClient.patch<LibraryTrack, LibraryTrack>(
      `/library/${encodeURIComponent(id)}`,
      patch
    ),

  async remove(_userName, id) {
    await axiosClient.delete(`/library/${encodeURIComponent(id)}`);
  },
};

export const libraryService: LibraryService = restLibraryService;
