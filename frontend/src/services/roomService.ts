import { roomApi } from '@/api/roomApi';
import type { RoomData } from '@/types';
import { nameKey } from '@/utils';
import { readJson, writeJson } from './storage';

const OWNERS_KEY = 'lt:roomOwners';

const owners = () => readJson<Record<string, string>>(OWNERS_KEY, {});

/**
 * Wraps the REST room API. The backend does not know room owners yet, so the
 * owner is tracked client-side in localStorage (roomId -> ownerName).
 */
export const roomService = {
  /** Never throws on a malformed body; backend errors propagate. */
  async list(): Promise<RoomData[]> {
    const rooms = await roomApi.getAllRooms();
    return Array.isArray(rooms) ? rooms : [];
  },

  get: (roomId: string) => roomApi.getRoomById(roomId),

  /** Creates a room and records `ownerName` as its owner. */
  async create(name: string, ownerName: string): Promise<RoomData> {
    const room = await roomApi.createRoom({ name: name.trim() });
    roomService.setOwner(room.roomId, ownerName);
    return room;
  },

  getOwner: (roomId: string): string | null => owners()[roomId] ?? null,

  setOwner(roomId: string, ownerName: string) {
    writeJson(OWNERS_KEY, { ...owners(), [roomId]: ownerName });
  },

  isOwner(roomId: string, userName?: string | null) {
    const owner = roomService.getOwner(roomId);
    return !!owner && !!userName && nameKey(owner) === nameKey(userName);
  },
};
