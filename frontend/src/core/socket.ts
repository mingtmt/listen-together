import { io, type Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

/** The single socket.io connection. Connected/disconnected by `useRoom`. */
export const socket: Socket = io(SOCKET_URL, { autoConnect: false });
