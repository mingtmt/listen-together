import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Power } from 'lucide-react';
import { useAuth } from '@/core/hooks';
import { cx } from '../lib';
import { NAV, isNavActive } from './nav';
import Spectrum from './Spectrum';
import Window from './Window';

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(t);
  }, []);
  return (
    <time className='h-clock' dateTime={now.toISOString()}>
      {now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
    </time>
  );
}

function StartMenu({ onClose }: { onClose: () => void }) {
  const { user, logout } = useAuth();
  return (
    <Window
      title='Haru Menu'
      icon='sparkles'
      tone='pink'
      className='h-startmenu'
      bodyClassName='h-startmenu-body'
    >
      <p className='h-startmenu-hello'>
        <Heart size={14} fill='currentColor' aria-hidden='true' />
        Xin chào, <b>{user?.name}</b>
      </p>
      <nav aria-label='Liên kết Haru Menu'>
        <ul>
          {NAV.map(({ to, label, Icon }) => (
            <li key={to}>
              <Link to={to} className='h-startmenu-item' onClick={onClose}>
                <Icon size={18} aria-hidden='true' />
                {label}
              </Link>
            </li>
          ))}
          <li>
            <button
              type='button'
              className='h-startmenu-item h-startmenu-item--off'
              onClick={() => {
                onClose();
                logout();
              }}
            >
              <Power size={18} aria-hidden='true' />
              Đăng xuất
            </button>
          </li>
        </ul>
      </nav>
    </Window>
  );
}

/** Bottom taskbar: Start button, nav "task" buttons and a system tray. */
export default function Taskbar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className='h-taskbar-wrap' ref={rootRef}>
      {open && <StartMenu onClose={() => setOpen(false)} />}
      <div className='h-taskbar'>
        <button
          type='button'
          className={cx('h-start', open && 'is-open')}
          aria-expanded={open}
          aria-label='Menu Haru'
          onClick={() => setOpen((o) => !o)}
        >
          <Heart size={18} fill='currentColor' aria-hidden='true' />
          <span>Haru</span>
        </button>
        <nav className='h-tasks' aria-label='Điều hướng chính'>
          {NAV.map((item) => {
            const active = isNavActive(item, pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                className='h-task'
                aria-current={active ? 'page' : undefined}
                data-active={active}
              >
                <item.Icon size={18} aria-hidden='true' />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className='h-tray'>
          <Spectrum variant='tray' className='h-tray-spec' />
          <span className='h-tray-user'>{user?.name}</span>
          <Clock />
        </div>
      </div>
    </div>
  );
}
