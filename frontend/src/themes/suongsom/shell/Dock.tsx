import { NavLink, useLocation } from 'react-router-dom';
import { LayoutGrid, Pause, Play } from 'lucide-react';
import { usePlayerControls } from '@/core/hooks';
import { AppIcon } from '../parts/AppIcon';
import { cx } from '../parts/cx';
import { activeNav, NAV } from './nav';

/** Floating dock: the four apps, the now-playing tile and the quick panel. */
export default function Dock({
  onTogglePanel,
  panelOpen,
}: {
  onTogglePanel: () => void;
  panelOpen: boolean;
}) {
  const { pathname } = useLocation();
  const current = activeNav(pathname);
  const p = usePlayerControls();

  return (
    <nav className='ss-dock' aria-label='Dock'>
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          className={() =>
            cx('ss-dock__item', current?.to === n.to && 'is-active')
          }
          aria-label={n.label}
        >
          <AppIcon icon={n.icon} tint={n.tint} />
          <span className='ss-dock__tip'>{n.label}</span>
          <span className='ss-dock__run' aria-hidden />
        </NavLink>
      ))}

      {p.nowPlaying && (
        <>
          <span className='ss-dock__sep' aria-hidden />
          <button
            type='button'
            className={cx(
              'ss-dock__item ss-dock__np',
              p.isPlaying && 'is-playing'
            )}
            onClick={p.togglePlay}
            disabled={!p.canControl}
            aria-label={
              p.isPlaying
                ? `Tạm dừng ${p.nowPlaying.title}`
                : `Phát ${p.nowPlaying.title}`
            }
          >
            <img src={p.nowPlaying.thumbnail} alt='' />
            <span className='ss-dock__np-glyph'>
              {p.isPlaying ? <Pause size={16} /> : <Play size={16} />}
            </span>
            <span className='ss-dock__tip'>{p.nowPlaying.title}</span>
            <span className='ss-dock__run' aria-hidden />
          </button>
        </>
      )}

      <span className='ss-dock__sep ss-dock__sep--grid' aria-hidden />
      <button
        type='button'
        className={cx('ss-dock__item ss-dock__grid', panelOpen && 'is-active')}
        onClick={onTogglePanel}
        aria-expanded={panelOpen}
        aria-controls='ss-quick-panel'
        aria-label='Bảng điều khiển nhanh'
      >
        <LayoutGrid size={22} />
        <span className='ss-dock__tip'>Điều khiển nhanh</span>
      </button>
    </nav>
  );
}
