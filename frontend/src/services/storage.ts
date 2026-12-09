import { nameKey } from '@/utils';

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

/** Per-user storage key, e.g. `lt:an:library`. */
export const userKey = (userName: string, domain: string) =>
  `lt:${nameKey(userName)}:${domain}`;
