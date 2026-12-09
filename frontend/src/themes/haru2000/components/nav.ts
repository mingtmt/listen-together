import {
  Library,
  ListMusic,
  Radio,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  Icon: LucideIcon;
  /** Extra path prefix that should also light the item (e.g. /room/:id). */
  alsoActive?: string;
}

export const NAV: NavItem[] = [
  { to: '/library', label: 'Thư viện', Icon: Library },
  { to: '/playlists', label: 'Playlist', Icon: ListMusic },
  { to: '/rooms', label: 'Phòng', Icon: Radio, alsoActive: '/room/' },
  { to: '/settings', label: 'Cài đặt', Icon: Settings },
];

export const isNavActive = (item: NavItem, pathname: string) =>
  pathname === item.to ||
  pathname.startsWith(`${item.to}/`) ||
  (!!item.alsoActive && pathname.startsWith(item.alsoActive));
