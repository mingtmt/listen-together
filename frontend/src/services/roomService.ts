import { roomApi } from '@/api/roomApi';
import type { RoomData } from '@/types';
import { nameKey } from '@/utils';

/** Wraps the REST room API. The backend records who created each room. */
export const roomService = {
  /** Never throws on a malformed body; backend errors propagate. */
  async list(): Promise<RoomData[]> {
    const rooms = await roomApi.getAllRooms();
    return Array.isArray(rooms) ? rooms : [];
  },

  get: (roomId: string) => roomApi.getRoomById(roomId),

  /** Creates a room; the logged-in user (from the session) becomes its owner. */
  create: (name: string): Promise<RoomData> =>
    roomApi.createRoom({ name: name.trim() }),

  isOwner(room: Pick<RoomData, 'ownerName'> | undefined, userName?: string | null) {
    const owner = room?.ownerName;
    return !!owner && !!userName && nameKey(owner) === nameKey(userName);
  },
};
