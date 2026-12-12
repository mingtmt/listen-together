import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { usePlayerControls } from '@/core/hooks';
import DesktopBackdrop from './components/Decor';
import DesktopIcons from './components/DesktopIcons';
import Dock from './components/Dock';
import Footer from './components/Footer';
import { Notices } from './components/Notices';
import PlayerMini from './components/PlayerMini';
import Taskbar from './components/Taskbar';

/**
 * Desktop shell: wallpaper, desktop icons, page "windows", persistent player
 * (docked column on wide screens, compact window above the taskbar otherwise)
 * and the taskbar. The Room page renders its own big player.
 */
export default function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { nowPlaying } = usePlayerControls();
  const inRoom = pathname.startsWith('/room/');

  return (
    <div
      className='haru-root'
      data-mini={!!nowPlaying && !inRoom}
      data-dock={!inRoom}
    >
      <DesktopBackdrop />
      <div className='h-shell'>
        <DesktopIcons />
        <main className='h-main'>
          <div className='h-page' key={pathname}>
            {children}
          </div>
          <Footer />
        </main>
        {!inRoom && <Dock />}
      </div>
      {!inRoom && <PlayerMini />}
      <Notices hideAudio={inRoom} />
      <Taskbar />
    </div>
  );
}
