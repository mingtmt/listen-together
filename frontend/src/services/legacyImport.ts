import axiosClient from '@/api/axiosClient';
import type { LibraryTrack, Playlist } from '@/types';
import { nameKey } from '@/utils';
import { readJson, userKey } from './storage';

/** Keys the old localStorage-only version wrote. */
const ROOM_OWNERS_KEY = 'lt:roomOwners';
const USERS_KEY = 'lt:users';

interface ImportResult {
  library: number;
  playlists: number;
  rooms: number;
}

/**
 * Uploads what the old frontend kept in this browser for `userName` (library,
 * playlists, rooms they created), then deletes it locally. Runs right after
 * login. Safe to repeat: the server skips items it already has. On failure the
 * local data is kept and the next login tries again.
 */
export async function importLegacyData(userName: string) {
  const libraryKey = userKey(userName, 'library');
  const playlistsKey = userKey(userName, 'playlists');
  const library = readJson<LibraryTrack[]>(libraryKey, []);
  const playlists = readJson<Playlist[]>(playlistsKey, []);
  const owners = readJson<Record<string, string>>(ROOM_OWNERS_KEY, {});
  const me = nameKey(userName);
  const rooms = Object.keys(owners).filter((id) => nameKey(owners[id]) === me);

  if (!library.length && !playlists.length && !rooms.length) {
    cleanupUser(me);
    return null;
  }

  try {
    const result = await axiosClient.post<ImportResult, ImportResult>(
      '/me/import',
      { library, playlists, rooms },
      { timeout: 60000 }
    );
    localStorage.removeItem(libraryKey);
    localStorage.removeItem(playlistsKey);
    const rest = Object.fromEntries(
      Object.entries(owners).filter(([id]) => !rooms.includes(id))
    );
    if (Object.keys(rest).length) {
      localStorage.setItem(ROOM_OWNERS_KEY, JSON.stringify(rest));
    } else {
      localStorage.removeItem(ROOM_OWNERS_KEY);
    }
    cleanupUser(me);
    return result;
  } catch (err) {
    console.warn('Could not import local data, will retry next login', err);
    return null;
  }
}

/** Drops the old client-side account record (passcode hash) of this name. */
function cleanupUser(key: string) {
  const users = readJson<Record<string, unknown>>(USERS_KEY, {});
  if (!(key in users)) return;
  delete users[key];
  if (Object.keys(users).length) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } else {
    localStorage.removeItem(USERS_KEY);
  }
}
