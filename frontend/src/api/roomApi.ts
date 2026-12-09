import axiosClient from './axiosClient';
import type { BackendResponse, CreateRoomPayload, RoomData } from '@/types';

// axiosClient's response interceptor unwraps `response.data`, so the second
// generic (the resolved type) is the body itself.
export const roomApi = {
  createRoom: async (payload: CreateRoomPayload): Promise<RoomData> => {
    const body = await axiosClient.post<
      BackendResponse<RoomData>,
      BackendResponse<RoomData>
    >('/rooms', payload);
    return body.data;
  },

  getRoomById: (id: string): Promise<RoomData> =>
    axiosClient.get<RoomData, RoomData>(`/rooms/${id}`),

  getAllRooms: (): Promise<RoomData[]> =>
    axiosClient.get<RoomData[], RoomData[]>('/rooms'),
};
