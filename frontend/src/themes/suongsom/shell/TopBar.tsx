import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { usePlayerControls } from '@/core/hooks';
import { useRoomStore } from '@/stores/useRoomStore';
import { hhmm, shortDate, useNow } from '../parts/clock';
import { cx } from '../parts/cx';
import { activeNav, NAV } from './nav';

interface Props {
  userName: string;
  panelOpen: boolean;
  onTogglePanel: () => void;
}

/** GNOME-like top bar: clock, workspace dots (navigation), status area. */
export default function TopBar({ userName, panelOpen, onTogglePanel }: Props) {
  const now = useNow();
  const { pathname } = useLocation();
  const player = usePlayerControls();
  const inRoom = useRoomStore((s) => s.isInRoom);
  const connected = useRoomStore((s) => s.socketConnected);
  const current = activeNav(pathname);

  return (
    <header className='ss-topbar'>
      <div className='ss-topbar__clock'>
        <span className='tabular-nums'>{hhmm(now)}</span>
        <span className='ss-topbar__date'>· {shortDate(now)}</span>
      </div>

      <nav className='ss-topbar__dots' aria-label='Điều hướng'>
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            title={n.label}
            aria-label={n.label}
            className={() => cx('ss-dot', current?.to === n.to && 'is-active')}
          >
            <span className='ss-dot__label'>{n.label}</span>
          </NavLink>
        ))}
      </nav>

      <button
        type='button'
        className={cx('ss-topbar__status', panelOpen && 'is-open')}
        onClick={onTogglePanel}
        aria-expanded={panelOpen}
        aria-controls='ss-quick-panel'
        title='Bảng điều khiển nhanh'
      >
        {inRoom &&
          (connected ? (
            <Wifi size={14} aria-label='Đã kết nối phòng' />
          ) : (
            <WifiOff size={14} aria-label='Mất kết nối' />
          ))}
        {player.muted || player.volume === 0 ? (
          <VolumeX size={14} />
        ) : (
          <Volume2 size={14} />
        )}
        <span className='ss-topbar__user'>{userName}</span>
        <ChevronDown size={14} className='ss-topbar__chev' />
      </button>
    </header>
  );
}
