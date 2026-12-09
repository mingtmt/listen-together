import { useAuthStore } from '@/stores/useAuthStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { nameKey } from '@/utils';

const isSameUser = (owner: string | null, name?: string | null) =>
  !!owner && !!name && nameKey(owner) === nameKey(name);

/** In a room: only the owner controls. Outside a room (local queue): always. */
export function canControlNow() {
  const { isInRoom, roomOwner } = useRoomStore.getState();
  return !isInRoom || isSameUser(roomOwner, useAuthStore.getState().user?.name);
}

export function useIsOwner() {
  const roomOwner = useRoomStore((s) => s.roomOwner);
  const name = useAuthStore((s) => s.user?.name);
  return isSameUser(roomOwner, name);
}

export function useCanControl() {
  const isInRoom = useRoomStore((s) => s.isInRoom);
  const isOwner = useIsOwner();
  return !isInRoom || isOwner;
}
