import {
  Disc3,
  FolderOpen,
  Settings2,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import type { AppTint } from '../parts/AppIcon';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  tint: AppTint;
}

export const NAV: NavItem[] = [
  { to: '/library', label: 'Thư viện', icon: FolderOpen, tint: 'blue' },
  { to: '/playlists', label: 'Playlist', icon: Disc3, tint: 'orange' },
  { to: '/rooms', label: 'Phòng', icon: UsersRound, tint: 'green' },
  { to: '/settings', label: 'Cài đặt', icon: Settings2, tint: 'slate' },
];

/** The nav item a path belongs to (`/playlists/x` -> Playlist, `/room/x` -> Phòng). */
export const activeNav = (path: string) =>
  NAV.find((n) => path === n.to || path.startsWith(`${n.to}/`)) ??
  (path.startsWith('/room/') ? NAV[2] : undefined);
