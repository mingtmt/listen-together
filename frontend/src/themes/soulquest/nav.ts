import type { SpriteName } from './sprites';

export interface NavItem {
  to: string;
  en: string;
  vi: string;
  flavor: string;
  icon: SpriteName;
}

/** Game-menu entries: INVENTORY / QUESTS / PARTY / OPTIONS. */
export const NAV: NavItem[] = [
  { to: '/library', en: 'INVENTORY', vi: 'Thư viện', flavor: 'Túi đồ', icon: 'chest' },
  { to: '/playlists', en: 'QUESTS', vi: 'Playlist', flavor: 'Hành trình', icon: 'map' },
  { to: '/rooms', en: 'PARTY', vi: 'Phòng', flavor: 'Tổ đội', icon: 'heart' },
  { to: '/settings', en: 'OPTIONS', vi: 'Cài đặt', flavor: 'Tùy chọn', icon: 'gear' },
];
