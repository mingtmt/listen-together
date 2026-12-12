import type { ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/core/hooks';
import Deck, { OnAir } from './Deck';
import { NeedleNotice } from './Notices';
import { issueInfo } from './utils';

const links = [
  { to: '/library', no: '01', label: 'Thư viện', en: 'The Collection' },
  { to: '/playlists', no: '02', label: 'Playlist', en: 'Records' },
  { to: '/rooms', no: '03', label: 'Phòng', en: 'Sessions' },
  { to: '/settings', no: '04', label: 'Cài đặt', en: 'Colophon' },
];

function Wordmark({ className = '' }: { className?: string }) {
  return (
    <Link
      to='/'
      className={`vn-wordmark ${className}`}
      aria-label='Listen Together'
    >
      <span>Listen</span> <em>Together</em>
    </Link>
  );
}

/** Desktop: vertical masthead rail. Nav reads as a table of contents. */
function Rail() {
  const { user, logout } = useAuth();
  const issue = issueInfo();
  return (
    <aside className='vn-rail'>
      <Link to='/' className='vn-rail__word' aria-label='Listen Together'>
        <span>Listen</span>
        <em>Together</em>
      </Link>
      <div className='vn-rail__col'>
        <div className='vn-rail__issue'>
          <p className='vn-kicker'>
            Vol. {issue.vol} / No. {issue.no}
          </p>
          <p className='vn-rail__tag'>
            Tạp chí nhỏ về những bản nhạc nghe chung, {issue.year}.
          </p>
        </div>
        <nav aria-label='Mục lục' className='vn-toc'>
          <p className='vn-label'>Mục lục</p>
          <ul>
            {links.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  className={({ isActive }) =>
                    `vn-toc__link ${isActive ? 'is-active' : ''}`
                  }
                >
                  <span className='vn-toc__no'>{l.no}</span>
                  <span className='vn-toc__text'>
                    <span className='vn-toc__label'>{l.label}</span>
                    <span className='vn-toc__en'>{l.en}</span>
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className='vn-rail__foot'>
          <OnAir />
          <p className='vn-label'>Độc giả</p>
          <p className='vn-rail__user'>{user?.name}</p>
          <button type='button' className='vn-link' onClick={logout}>
            Đăng xuất
          </button>
        </div>
      </div>
    </aside>
  );
}

/** Tablet / phone: the masthead folds into a top bar with a 4-up contents strip. */
function TopBar() {
  const { user, logout } = useAuth();
  const issue = issueInfo();
  return (
    <header className='vn-top'>
      <div className='vn-top__row'>
        <Wordmark />
        <p className='vn-top__issue vn-kicker'>
          Vol. {issue.vol} / No. {issue.no}
        </p>
        <div className='vn-top__user'>
          <OnAir className='vn-top__air' />
          <span className='vn-top__name'>{user?.name}</span>
          <button
            type='button'
            className='vn-glyph'
            onClick={logout}
            title='Đăng xuất'
            aria-label='Đăng xuất'
          >
            <LogOut size={18} strokeWidth={1.5} />
          </button>
        </div>
      </div>
      <nav aria-label='Mục lục' className='vn-top__nav'>
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            className={({ isActive }) =>
              `vn-top__link ${isActive ? 'is-active' : ''}`
            }
          >
            <span className='vn-top__no'>{l.no}</span>
            <span>{l.label}</span>
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  // the Room page carries its own, larger prompt
  const inRoom = useLocation().pathname.startsWith('/room/');
  return (
    <div className='vn-root vn-shell'>
      <a href='#vn-main' className='vn-skip'>
        Bỏ qua điều hướng
      </a>
      <Rail />
      <TopBar />
      <div className='vn-shell__body'>
        <main id='vn-main' className='vn-main'>
          {children}
        </main>
        <Deck />
        {!inRoom && <NeedleNotice />}
      </div>
    </div>
  );
}
