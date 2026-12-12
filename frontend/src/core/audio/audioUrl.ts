/**
 * Backend base URL, same logic as api/axiosClient.ts and core/socket.ts.
 * VITE_BACKEND_URL may be '/' (same-origin proxy): then the URL is `/audio/<id>`.
 */
const BACKEND = (
  import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000'
).replace(/\/+$/, '');

export const audioUrl = (videoId: string) =>
  `${BACKEND}/audio/${encodeURIComponent(videoId)}`;

export const audioInfoUrl = (videoId: string) => `${audioUrl(videoId)}/info`;
