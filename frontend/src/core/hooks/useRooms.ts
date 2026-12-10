import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { errorMessage } from '@/services/errors';
import { roomService } from '@/services/roomService';
import { useAuthStore } from '@/stores/useAuthStore';
import type { RoomData } from '@/types';

/** Normalises a typed room code: trimmed, uppercase. */
const toCode = (code: string) => code.trim().toUpperCase();

export function useRooms() {
  const navigate = useNavigate();
  const userName = useAuthStore((s) => s.user?.name);

  const query = useQuery({ queryKey: ['rooms'], queryFn: roomService.list });

  const create = useMutation({
    mutationFn: (name: string) => {
      if (!userName) throw new Error('Bạn chưa đăng nhập');
      return roomService.create(name);
    },
    onSuccess: (room) => navigate(`/room/${room.roomId}`),
  });

  return {
    rooms: query.data ?? ([] as RoomData[]),
    isLoading: query.isLoading,
    /** True when the room list could not be fetched (e.g. backend offline). */
    isError: query.isError,
    refetch: query.refetch,

    /** Creates a room as the current user (becomes owner) and navigates into it. */
    createRoom: (name: string) => create.mutate(name),
    isCreating: create.isPending,
    /** Vietnamese message of the last failed creation, or null. */
    createError: create.isError
      ? errorMessage(create.error, 'Không thể tạo phòng, vui lòng thử lại.')
      : null,

    /** Navigates to /room/<CODE>. Does nothing for an empty code. */
    joinRoom: (code: string) => {
      const roomId = toCode(code);
      if (roomId) navigate(`/room/${roomId}`);
    },
    /** True when the current user created this room. */
    isMine: (roomId: string) =>
      roomService.isOwner(
        query.data?.find((r) => r.roomId === roomId),
        userName
      ),
  };
}
