import { useEffect } from 'react';
import { socket } from '@/core/socket';
import { useRoomStore } from '@/stores/useRoomStore';
import type { LoopMode, RoomData, VideoItem } from '@/types';
import { playerRef } from './playerRef';

interface SyncState {
  currentTime: number;
  isPlaying: boolean;
  loopMode: LoopMode;
  isShuffle: boolean;
  currentIdx: number;
}

/** Registers the room socket listeners that drive the shared player state. */
export function useRoomSocket() {
  useEffect(() => {
    const handleRoomUpdate = (room: RoomData) => {
      useRoomStore.setState({
        roomName: room.name,
        roomOwner: room.ownerName ?? null,
        playlist: room.playlist,
        currentIdx: room.currentIdx,
        isPlaying: room.isPlaying,
        loopMode: room.loopMode,
        isShuffle: room.isShuffle,
      });

      if (playerRef.current) {
        if (room.isPlaying) playerRef.current.playVideo();
        else playerRef.current.pauseVideo();
      }
    };

    const handlePlaylistUpdated = (playlist: VideoItem[]) => {
      useRoomStore.setState({ playlist });
    };

    const handleGetSyncState = (requesterId: string) => {
      if (playerRef.current) {
        const { isPlaying, loopMode, isShuffle, currentIdx } =
          useRoomStore.getState();
        const state: SyncState = {
          currentTime: playerRef.current.getCurrentTime(),
          isPlaying,
          loopMode,
          isShuffle,
          currentIdx,
        };
        socket.emit('sendSyncState', { toUserId: requesterId, state });
      }
    };

    const handleApplySyncState = (state: SyncState) => {
      useRoomStore.setState({
        currentIdx: state.currentIdx,
        isPlaying: state.isPlaying,
        loopMode: state.loopMode,
        isShuffle: state.isShuffle,
        targetTime: state.currentTime,
      });
    };

    const handlePlay = () => {
      if (playerRef.current) {
        playerRef.current.playVideo();
        useRoomStore.setState({ isPlaying: true });
      }
    };

    const handlePause = () => {
      if (playerRef.current) {
        playerRef.current.pauseVideo();
        useRoomStore.setState({ isPlaying: false });
      }
    };

    const handleSeek = (time: number) => {
      playerRef.current?.seekTo(time, true);
    };

    const handleConnect = () =>
      useRoomStore.setState({ socketConnected: true });
    const handleDisconnect = () =>
      useRoomStore.setState({ socketConnected: false });

    socket.on('applyRoomState', handleRoomUpdate);
    socket.on('roomUpdated', handleRoomUpdate);
    socket.on('playlistUpdated', handlePlaylistUpdated);
    socket.on('getSyncState', handleGetSyncState);
    socket.on('applySyncState', handleApplySyncState);
    socket.on('play', handlePlay);
    socket.on('pause', handlePause);
    socket.on('seek', handleSeek);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    return () => {
      socket.off('applyRoomState', handleRoomUpdate);
      socket.off('roomUpdated', handleRoomUpdate);
      socket.off('playlistUpdated', handlePlaylistUpdated);
      socket.off('getSyncState', handleGetSyncState);
      socket.off('applySyncState', handleApplySyncState);
      socket.off('play', handlePlay);
      socket.off('pause', handlePause);
      socket.off('seek', handleSeek);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, []);
}
