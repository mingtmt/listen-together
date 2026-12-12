import type { KeyboardEvent, ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth, usePlayerControls } from '@/core/hooks';
import { AudioUnlock } from './AudioUnlock';
import { Say } from './Dialogue';
import { DialogueDock, NextUp, NowCard } from './NowPlaying';
import { Sprite } from './Pixel';
import { Stage } from './Scene';
import { NAV } from './nav';
import { btnGhostSm } from './cls';

/** Arrow keys move the ♥ cursor between menu entries (focus roving). */
function onMenuKeys(e: KeyboardEvent<HTMLElement>) {
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key))
    return;
  const links = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('a'));
  const i = links.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  e.preventDefault();
  const dir = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1;
  links[(i + dir + links.length) % links.length].focus();
}

function SideMenu() {
  return (
    <nav onKeyDown={onMenuKeys} aria-label='Menu chính' className='sq-menu'>
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} className='sq-menu__item'>
          <Sprite name='heartRed' px={3} className='sq-menu__cursor' />
          <span className='sq-menu__ico'>
            <Sprite name={n.icon} px={3} />
          </span>
          <span className='sq-menu__text'>
            <span className='sq-menu__en'>{n.en}</span>
            <span className='sq-menu__vi'>
              {n.vi} <em>· {n.flavor}</em>
            </span>
          </span>
        </NavLink>
      ))}
    </nav>
  );
}

function BottomBar() {
  return (
    <nav onKeyDown={onMenuKeys} aria-label='Menu chính' className='sq-bar'>
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} className='sq-bar__item'>
          <Sprite name='heartRed' px={2} className='sq-bar__cursor' />
          <span className='sq-bar__ico'>
            <Sprite name={n.icon} px={2} />
          </span>
          <span>{n.vi}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function TopStrip() {
  return (
    <div className='sq-strip' aria-hidden>
      <div className='sq-strip__cell'>
        <span className='sq-strip__logo'>
          <Sprite name='heart' px={3} className='sq-heart-color' />
        </span>
        <p>
          NHẠC LÀ MỘT CUỘC CHƠI.
          <br />
          CÙNG NGHE THEO CÁCH CỦA BẠN.
        </p>
      </div>
      <p className='sq-strip__mid'>
        KHÔNG QUẢNG CÁO. KHÔNG NGẮT QUÃNG.
        <br />
        CHỈ CÓ NHẠC VÀ BẠN BÈ.
      </p>
      <div className='sq-strip__cell sq-strip__cell--end'>
        <p>
          TẠO RA CHO NGƯỜI NGHE,
          <br />
          KHÔNG PHẢI THUẬT TOÁN.
        </p>
        <Sprite name='phones' px={4} className='sq-strip__phones' />
      </div>
    </div>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { nowPlaying } = usePlayerControls();
  const { pathname } = useLocation();
  const inRoom = pathname.startsWith('/room/');

  return (
    <div className='sq-root' data-dock={nowPlaying ? 'on' : 'idle'}>
      <div className='sq-frame'>
        <TopStrip />

        <header className='sq-mhead'>
          <Link to='/rooms' className='sq-mhead__logo'>
            <Sprite name='heart' px={3} className='sq-heart-color' />
            <span>
              LISTEN <b>TOGETHER</b>
            </span>
          </Link>
          <span className='sq-mhead__user'>
            <Sprite name='heartRed' px={2} />
            {user?.name}
          </span>
        </header>

        <div className='sq-grid'>
          <aside className='sq-left'>
            <Link
              to='/rooms'
              className='sq-bigtitle'
              aria-label='Listen Together'
            >
              <span>LISTEN</span>
              <span className='sq-bigtitle__hl'>TOGETHER</span>
            </Link>
            <p className='sq-sub'>
              PHÒNG NGHE NHẠC CÙNG NHAU
              <br />
              MỖI BÀI HÁT LÀ MỘT CHẶNG ĐƯỜNG
            </p>
            <Link to='/rooms' className='sq-btn sq-btn--cta'>
              Bắt đầu hành trình
            </Link>

            <SideMenu />

            <div className='sq-box sq-player'>
              <Say className='sq-player__hi'>
                Xin chào, <b>{user?.name}</b>.
              </Say>
              <button type='button' className={btnGhostSm} onClick={logout}>
                Đăng xuất
              </button>
            </div>
          </aside>

          <main className='sq-main' id='sq-main'>
            {!inRoom && <Stage size='compact' className='sq-main__band' />}
            {!inRoom && <AudioUnlock className='sq-unlock--global' />}
            <div className='sq-page'>{children}</div>
            <DialogueDock />
          </main>

          <aside className='sq-right' aria-label='Thẻ bài hát'>
            <NowCard />
            <NextUp />
            <div className='sq-tagbox'>
              <p className='sq-tagbox__t'>
                ÂM NHẠC CHẠM TỚI TIM
                <br />
                <span>KHI CHÚNG TA CÙNG NGHE</span>
              </p>
              <div className='sq-tagbox__row' aria-hidden>
                <Sprite name='note' px={4} />
                <Sprite name='phones' px={4} />
                <Sprite name='starGold' px={4} />
                <Sprite name='heartRed' px={4} />
                <Sprite name='note' px={4} flip />
              </div>
            </div>
          </aside>
        </div>
      </div>

      <BottomBar />
    </div>
  );
}
