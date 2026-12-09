import { useEffect } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLibraryStore } from '@/stores/useLibraryStore';
import { usePlaylistStore } from '@/stores/usePlaylistStore';

/** Loads the logged-in user's library and playlists (and clears them on logout). */
export default function SessionSync() {
  const userName = useAuthStore((s) => s.user?.name ?? null);

  useEffect(() => {
    void useLibraryStore.getState().load(userName);
    void usePlaylistStore.getState().load(userName);
  }, [userName]);

  return null;
}
