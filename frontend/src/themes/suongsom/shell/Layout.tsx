import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/core/hooks';
import AudioNotices from '../parts/AudioNotices';
import Visualizer from '../parts/Visualizer';
import Wallpaper from '../parts/Wallpaper';
import Dock from './Dock';
import QuickPanel from './QuickPanel';
import TopBar from './TopBar';

/**
 * The desktop: wallpaper, top bar, page area, quick-settings column (a sheet
 * below desktop width), cava bars and the dock.
 */
export default function Layout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  // The sheet remembers the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const panelOpen = openOn === pathname;
  const setPanelOpen = (open: boolean) => setOpenOn(open ? pathname : null);
  const inRoom = pathname.startsWith('/room/');

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen]);

  const toggle = () => setPanelOpen(!panelOpen);

  return (
    <div className='ss-root'>
      <Wallpaper variant={inRoom ? 'night' : 'day'} />
      <TopBar
        userName={user?.name ?? ''}
        panelOpen={panelOpen}
        onTogglePanel={toggle}
      />
      <div className='ss-desktop'>
        <main className='ss-main'>{children}</main>
        <QuickPanel open={panelOpen} onClose={() => setPanelOpen(false)} />
      </div>
      <Visualizer className='ss-viz--desk' />
      <AudioNotices />
      <Dock onTogglePanel={toggle} panelOpen={panelOpen} />
    </div>
  );
}
