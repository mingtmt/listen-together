import { useEffect } from 'react';
import { socket } from '@/core/socket';
import { addTracks, playTracks } from '@/core/player/actions';
import { useCanControl, useIsOwner } from '@/core/player/permissions';
import { useLibraryStore } from '@/stores/useLibraryStore';
import { usePlaylistStore } from '@/stores/usePlaylistStore';
import { useRoomStore } from '@/stores/useRoomStore';
import type { LibraryTrack } from '@/types';
import { useRoomExperience } from './useRoomExperience';

/**
 * Joins a room for as long as the calling component is mounted: connects the
 * socket, emits joinRoom + requestSync (again after every reconnect) and
 * leaves + resets playback state on unmount. Use it once, in the Room page.
 */
export function useRoom(rawRoomId: string | undefined) {
  const roomId = (rawRoomId ?? '').toUpperCase();

  useEffect(() => {
    if (!roomId) return;
    // The owner arrives with the room state from the server (applyRoomState).
    useRoomStore.getState().enterRoom(roomId, null);

    const onConnect = () => {
      socket.emit('joinRoom', roomId);
      socket.emit('requestSync', roomId);
    };
    socket.on('connect', onConnect);
    if (socket.connected) onConnect();
    else socket.connect();

    return () => {
      if (socket.connected) socket.emit('leaveRoom', roomId);
      socket.off('connect', onConnect);
      socket.disconnect();
      useRoomStore.getState().resetRoom();
    };
  }, [roomId]);

  const roomName = useRoomStore((s) => s.roomName);
  const roomOwner = useRoomStore((s) => s.roomOwner);
  const isConnected = useRoomStore((s) => s.socketConnected);
  const isOwner = useIsOwner();
  const canControl = useCanControl();

  return {
    roomId,
    /** Empty until the first state arrives from the server. */
    roomName,
    roomOwner,
    isConnected,
    /** True when the current user created this room (controls enabled). Listeners get false. */
    isOwner,
    canControl,
    /** The backend does not report presence yet. */
    memberCount: null as number | null,
    ...useRoomExperience(),

    /** Owner only: clears the queue, then adds every track of a playlist in order. */
    loadPlaylist: async (playlistId: string) => {
      const playlist = usePlaylistStore
        .getState()
        .playlists.find((p) => p.id === playlistId);
      if (!playlist) return;
      const byId = new Map(
        useLibraryStore.getState().tracks.map((t) => [t.id, t])
      );
      await playTracks(playlist.trackIds.flatMap((id) => byId.get(id) ?? []));
    },

    /** Owner only: appends one library track to the room queue. */
    addTrack: (track: LibraryTrack) => addTracks([track]),
  };
}
