import type { ReactNode } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Headphones } from 'lucide-react';
import { useAuth } from '@/core/hooks';
import NowPlayingBar from './NowPlayingBar';

const links = [
  { to: '/library', label: 'Thư viện' },
  { to: '/playlists', label: 'Playlist' },
  { to: '/rooms', label: 'Phòng' },
  { to: '/settings', label: 'Cài đặt' },
];

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className='min-h-screen bg-slate-50 pb-32 text-slate-900'>
      <header className='border-b border-slate-200 bg-white'>
        <div className='mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3'>
          <Link to='/' className='flex items-center gap-2 font-bold'>
            <Headphones size={20} /> Listen Together
          </Link>
          <nav className='order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto'>
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm whitespace-nowrap ${isActive ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-slate-100'}`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className='ml-auto flex items-center gap-3 text-sm'>
            <span className='text-slate-600'>{user?.name}</span>
            <button
              onClick={logout}
              className='rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-100'
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </header>
      <main className='mx-auto max-w-5xl px-4 py-6'>{children}</main>
      <NowPlayingBar />
    </div>
  );
}
