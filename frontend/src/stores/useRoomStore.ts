import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ChillSettings,
  LoopMode,
  RoomMode,
  StageSettings,
  VideoItem,
} from '@/types';

export const DEFAULT_CHILL: ChillSettings = { wallpaperId: 'default', sfx: {} };
export const DEFAULT_STAGE: StageSettings = { fxIntensity: 0.6 };

/**
 * Playback + room state. The same fields are used in a room (synced through
 * socket events) and in local mode (`isInRoom === false`).
 */
interface RoomState {
  roomId: string;
  roomName: string;
  isInRoom: boolean;
  /** Owner name from the local owner map; null when unknown. */
  roomOwner: string | null;
  /** Socket connection status (maintained by PlayerEngine). */
  socketConnected: boolean;

  /* Queue / playback (synced) */
  playlist: VideoItem[];
  currentIdx: number;
  isPlaying: boolean;
  loopMode: LoopMode;
  isShuffle: boolean;
  /** Seek target applied once the player is ready (see PlayerEngine). */
  targetTime: number;

  /* Local-only audio */
  volume: number;
  isMuted: boolean;

  /* Room experience (client-side only, never sent to the backend) */
  mode: RoomMode;
  chill: ChillSettings;
  stage: StageSettings;

  setRoomId: (id: string) => void;
  setIsInRoom: (status: boolean) => void;
  setPlaylist: (playlist: VideoItem[]) => void;
  setCurrentIdx: (idx: number | ((prev: number) => number)) => void;
  setIsPlaying: (status: boolean) => void;
  setVolume: (vol: number) => void;
  setIsMuted: (status: boolean) => void;
  setLoopMode: (mode: LoopMode) => void;
  setIsShuffle: (status: boolean) => void;
  setTargetTime: (time: number) => void;

  setMode: (mode: RoomMode) => void;
  setChill: (patch: Partial<ChillSettings>) => void;
  /** Sets one sound effect volume (0..1); 0 removes it. */
  setChillSfx: (id: string, volume: number) => void;
  setStage: (patch: Partial<StageSettings>) => void;

  enterRoom: (roomId: string, owner: string | null) => void;
  resetRoom: () => void;
}

const initialPlayback = {
  roomId: '',
  roomName: '',
  isInRoom: false,
  roomOwner: null,
  playlist: [] as VideoItem[],
  currentIdx: 0,
  isPlaying: false,
  loopMode: 'none' as LoopMode,
  isShuffle: false,
  targetTime: 0,
  mode: 'classic' as RoomMode,
};

export const useRoomStore = create<RoomState>()(
  persist(
    (set) => ({
      ...initialPlayback,
      socketConnected: false,
      volume: 50,
      isMuted: false,
      chill: DEFAULT_CHILL,
      stage: DEFAULT_STAGE,

      setRoomId: (id) => set({ roomId: id }),
      setIsInRoom: (status) => set({ isInRoom: status }),
      setPlaylist: (playlist) => set({ playlist }),

      setCurrentIdx: (idxOrUpdater) =>
        set((state) => ({
          currentIdx:
            typeof idxOrUpdater === 'function'
              ? idxOrUpdater(state.currentIdx)
              : idxOrUpdater,
        })),

      setIsPlaying: (status) => set({ isPlaying: status }),
      setVolume: (vol) => set({ volume: vol }),
      setIsMuted: (status) => set({ isMuted: status }),
      setLoopMode: (mode) => set({ loopMode: mode }),
      setIsShuffle: (status) => set({ isShuffle: status }),
      setTargetTime: (time) => set({ targetTime: time }),

      setMode: (mode) => set({ mode }),
      setChill: (patch) => set((s) => ({ chill: { ...s.chill, ...patch } })),
      setChillSfx: (id, volume) =>
        set((s) => {
          const sfx = { ...s.chill.sfx };
          if (volume > 0) sfx[id] = Math.min(volume, 1);
          else delete sfx[id];
          return { chill: { ...s.chill, sfx } };
        }),
      setStage: (patch) => set((s) => ({ stage: { ...s.stage, ...patch } })),

      enterRoom: (roomId, owner) =>
        set({ ...initialPlayback, roomId, isInRoom: true, roomOwner: owner }),
      resetRoom: () => set(initialPlayback),
    }),
    {
      name: 'lt:room',
      partialize: (s) => ({
        volume: s.volume,
        isMuted: s.isMuted,
        chill: s.chill,
        stage: s.stage,
      }),
    }
  )
);
