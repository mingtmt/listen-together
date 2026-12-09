import { useRoomStore } from '@/stores/useRoomStore';

/**
 * Client-side room experience state (mode + chill/stage settings). Not synced
 * with the backend; every client picks its own mode. Persisted: chill, stage.
 */
export function useRoomExperience() {
  const mode = useRoomStore((s) => s.mode);
  const setMode = useRoomStore((s) => s.setMode);
  const chill = useRoomStore((s) => s.chill);
  const setChill = useRoomStore((s) => s.setChill);
  const setChillSfx = useRoomStore((s) => s.setChillSfx);
  const stage = useRoomStore((s) => s.stage);
  const setStage = useRoomStore((s) => s.setStage);

  return { mode, setMode, chill, setChill, setChillSfx, stage, setStage };
}
