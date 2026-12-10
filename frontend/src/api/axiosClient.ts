import axios, { isAxiosError } from 'axios';
import { ServiceError, type ServiceErrorCode } from '@/services/errors';
import { sessionBridge } from './session';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

axiosClient.interceptors.request.use((config) => {
  const token = sessionBridge.token();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

interface ApiErrorBody {
  code?: ServiceErrorCode;
  message?: string;
  lockedUntil?: number;
  attemptsLeft?: number;
}

/**
 * Unwraps `response.data`, and turns failures into ServiceError: the backend's
 * `{ code, message }` body when present, otherwise a generic Vietnamese message.
 */
axiosClient.interceptors.response.use(
  (response) => response?.data ?? response,
  (error: unknown) => {
    if (!isAxiosError(error)) return Promise.reject(error);
    const status = error.response?.status;
    const data = error.response?.data as ApiErrorBody | undefined;

    if (!error.response) {
      return Promise.reject(
        new ServiceError('NETWORK', 'Không kết nối được máy chủ, vui lòng thử lại')
      );
    }
    if (data?.code === 'NOT_AUTHENTICATED') sessionBridge.unauthorized();
    if (data?.code && data.message) {
      return Promise.reject(
        new ServiceError(data.code, data.message, {
          lockedUntil: data.lockedUntil,
          attemptsLeft: data.attemptsLeft,
        })
      );
    }
    if (status === 404) {
      return Promise.reject(new ServiceError('NOT_FOUND', 'Không tìm thấy dữ liệu'));
    }
    console.error('Request failed:', data ?? error.message);
    return Promise.reject(error);
  }
);

export default axiosClient;
