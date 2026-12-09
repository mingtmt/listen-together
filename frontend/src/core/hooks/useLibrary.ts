import { useMemo } from 'react';
import { youtubeService } from '@/services/youtubeService';
import { useLibraryStore } from '@/stores/useLibraryStore';
import type {
  LibraryFilter,
  LibraryTrack,
  TrackMetadata,
  TrackPreview,
} from '@/types';

/** Pure filter used by `useLibrary` (text matches title/author/artist/tags/note). */
export function filterTracks(
  tracks: LibraryTrack[],
  filter: LibraryFilter = {}
) {
  const text = filter.text?.trim().toLowerCase();
  return tracks.filter((t) => {
    if (filter.favoriteOnly && !t.favorite) return false;
    if (filter.tag && !t.tags.includes(filter.tag)) return false;
    if (filter.mood && t.mood !== filter.mood) return false;
    if (!text) return true;
    return [t.title, t.customTitle, t.author, t.artist, t.note, ...t.tags]
      .filter(Boolean)
      .some((v) => v!.toLowerCase().includes(text));
  });
}

/** `customTitle || title` */
export const trackTitle = (t: Pick<LibraryTrack, 'title' | 'customTitle'>) =>
  t.customTitle?.trim() || t.title;

export function useLibrary(filter?: LibraryFilter) {
  const tracks = useLibraryStore((s) => s.tracks);
  const isLoading = useLibraryStore((s) => s.isLoading);
  const add = useLibraryStore((s) => s.add);
  const update = useLibraryStore((s) => s.update);
  const remove = useLibraryStore((s) => s.remove);

  const { text, tag, mood, favoriteOnly } = filter ?? {};
  const filtered = useMemo(
    () => filterTracks(tracks, { text, tag, mood, favoriteOnly }),
    [tracks, text, tag, mood, favoriteOnly]
  );
  const allTags = useMemo(
    () => [...new Set(tracks.flatMap((t) => t.tags))].sort(),
    [tracks]
  );
  const allMoods = useMemo(
    () =>
      [
        ...new Set(tracks.map((t) => t.mood).filter(Boolean) as string[]),
      ].sort(),
    [tracks]
  );

  return {
    /** Whole library (newest first). */
    tracks,
    /** `tracks` narrowed by the filter passed to the hook. */
    filtered,
    allTags,
    allMoods,
    isLoading,

    getTrack: (id: string) => tracks.find((t) => t.id === id),

    /**
     * Step 1 of adding: parse a pasted link and fetch its info.
     * Throws ServiceError INVALID_URL. `preview.duplicate` is set when already saved.
     */
    previewUrl: async (url: string): Promise<TrackPreview> => {
      const info = await youtubeService.resolve(url);
      return {
        ...info,
        duplicate:
          useLibraryStore
            .getState()
            .tracks.find((t) => t.videoId === info.videoId) ?? null,
      };
    },

    /** Step 2: save a preview with the user's metadata. Throws ServiceError DUPLICATE. */
    saveTrack: (preview: TrackPreview, metadata: TrackMetadata = {}) =>
      add({
        videoId: preview.videoId,
        title: preview.title,
        author: preview.author,
        thumbnail: preview.thumbnail,
        ...metadata,
      }),

    updateTrack: (
      id: string,
      patch: Partial<TrackMetadata & { title: string }>
    ) => update(id, patch),
    toggleFavorite: (id: string) => {
      const track = useLibraryStore.getState().tracks.find((t) => t.id === id);
      return track ? update(id, { favorite: !track.favorite }) : undefined;
    },
    /** Deletes the track and removes it from every playlist. */
    removeTrack: remove,
  };
}
