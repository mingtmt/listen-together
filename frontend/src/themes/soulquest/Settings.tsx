import { useAuth, useTheme } from '@/core/hooks';
import { BpmControl } from './BpmControl';
import { Dialogue } from './Dialogue';
import { HeroHeart } from './Scene';
import { SoundForge } from './SoundForge';
import { Heading } from './ui';
import { btnGhostSm } from './cls';

export default function Settings() {
  const { themes, themeId, setTheme } = useTheme();
  const { user, logout } = useAuth();

  return (
    <div className='sq-stack'>
      <Heading tag='OPTIONS · TÙY CHỌN' title='Cài đặt' icon='gear' />

      <Dialogue text='Chỉnh lại thế giới theo ý bạn. Mọi thay đổi được lưu tự động.' />

      <section className='sq-box sq-panel' aria-labelledby='sq-set-theme'>
        <p className='sq-eyebrow'>THEME</p>
        <h2 className='sq-h2' id='sq-set-theme'>
          Giao diện
        </h2>
        <div className='sq-themes'>
          {themes.map((t) => (
            <button
              key={t.id}
              type='button'
              onClick={() => setTheme(t.id)}
              aria-pressed={t.id === themeId}
              className='sq-box sq-theme'
            >
              <span
                className='sq-theme__swatch'
                style={{
                  background: t.preview.background,
                  color: t.preview.accent,
                  fontFamily: t.preview.fontFamily,
                  borderColor: t.preview.accent,
                }}
              >
                {t.name}
              </span>
              <span className='sq-theme__desc'>{t.description}</span>
              <span className='sq-theme__state'>
                {t.id === themeId ? '♥ ĐANG DÙNG' : 'CHỌN'}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className='sq-box sq-panel' aria-labelledby='sq-set-beat'>
        <p className='sq-eyebrow'>HEARTBEAT</p>
        <h2 className='sq-h2' id='sq-set-beat'>
          Nhịp tim (BPM)
        </h2>
        <div className='sq-beatrow'>
          <HeroHeart size='sm' />
          <BpmControl />
        </div>
        <p className='sq-stats mt-2'>
          AUTO tự dò nhịp từ bài hát. MANUAL: gõ TAP theo nhịp để trái tim đập
          cùng bạn.
        </p>
      </section>

      <SoundForge />

      <section className='sq-box sq-panel' aria-labelledby='sq-set-user'>
        <p className='sq-eyebrow'>PLAYER</p>
        <h2 className='sq-h2' id='sq-set-user'>
          Tài khoản
        </h2>
        <p className='sq-say'>
          <span aria-hidden>* </span>Đăng nhập với tên: <b>{user?.name}</b>
        </p>
        <div className='sq-form__actions sq-form__actions--start'>
          <button type='button' className={btnGhostSm} onClick={logout}>
            Đăng xuất
          </button>
        </div>
      </section>
    </div>
  );
}
