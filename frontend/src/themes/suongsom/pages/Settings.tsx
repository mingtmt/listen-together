import { useState } from 'react';
import {
  Check,
  Info,
  LogOut,
  Palette,
  SlidersVertical,
  UserRound,
} from 'lucide-react';
import { useAuth, useTheme } from '@/core/hooks';
import EqPanel from '../parts/EqPanel';
import { Btn, Confirm, Window } from '../parts/ui';
import { cx } from '../parts/cx';

type Section = 'appearance' | 'sound' | 'account' | 'about';

const SECTIONS: { id: Section; label: string; icon: typeof Palette }[] = [
  { id: 'appearance', label: 'Giao diện', icon: Palette },
  { id: 'sound', label: 'Âm thanh', icon: SlidersVertical },
  { id: 'account', label: 'Tài khoản', icon: UserRound },
  { id: 'about', label: 'Giới thiệu', icon: Info },
];

export default function Settings() {
  const { themes, themeId, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const [section, setSection] = useState<Section>('appearance');
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <Window
        title='Cài đặt'
        subtitle={SECTIONS.find((s) => s.id === section)?.label}
        sidebar={
          <nav className='ss-places' aria-label='Mục cài đặt'>
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type='button'
                className={cx('ss-place', section === s.id && 'is-active')}
                aria-pressed={section === s.id}
                onClick={() => setSection(s.id)}
              >
                <s.icon size={16} aria-hidden />
                <span className='ss-place__label'>{s.label}</span>
              </button>
            ))}
          </nav>
        }
      >
        {section === 'appearance' && (
          <>
            <p className='ss-section-label'>Chủ đề</p>
            <p className='ss-muted ss-small ss-gap-b'>
              Mỗi chủ đề là một bố cục riêng. Lựa chọn được lưu theo tài khoản
              và đi theo bạn sang máy khác. Nhạc vẫn phát khi đổi.
            </p>
            <ul className='ss-themes'>
              {themes.map((t) => (
                <li key={t.id}>
                  <button
                    type='button'
                    className={cx('ss-themecard', t.id === themeId && 'is-on')}
                    aria-pressed={t.id === themeId}
                    onClick={() => setTheme(t.id)}
                  >
                    <span
                      className='ss-themecard__preview'
                      style={{
                        background: t.preview.background,
                        color: t.preview.accent,
                        fontFamily: t.preview.fontFamily,
                      }}
                    >
                      {t.name}
                      {t.id === themeId && (
                        <span className='ss-themecard__check'>
                          <Check size={14} />
                        </span>
                      )}
                    </span>
                    <span className='ss-themecard__desc'>{t.description}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {section === 'sound' && (
          <>
            <p className='ss-muted ss-small ss-gap-b'>
              Equalizer chỉ áp dụng trên máy của bạn, không ảnh hưởng người khác
              trong phòng. Cài đặt được lưu lại cho lần sau.
            </p>
            <EqPanel />
          </>
        )}

        {section === 'account' && (
          <div className='ss-account'>
            <span className='ss-avatar ss-avatar--xl' aria-hidden>
              {user?.name.slice(0, 1).toUpperCase()}
            </span>
            <p className='ss-account__name'>{user?.name}</p>
            <p className='ss-muted ss-small'>
              Tham gia{' '}
              {user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString('vi-VN')
                : ''}
            </p>
            <div className='ss-boxed ss-boxed--narrow'>
              <div className='ss-boxed__row ss-boxed__row--static'>
                <span>Thư viện & playlist</span>
                <span className='ss-muted'>Lưu trên máy chủ</span>
              </div>
              <div className='ss-boxed__row ss-boxed__row--static'>
                <span>Bảo vệ tên</span>
                <span className='ss-muted'>Khoá 1 giờ sau 6 lần sai</span>
              </div>
            </div>
            <Btn variant='danger' onClick={() => setConfirm(true)}>
              <LogOut size={15} /> Đăng xuất
            </Btn>
          </div>
        )}

        {section === 'about' && (
          <div className='ss-about'>
            <p className='ss-about__title'>Listen Together</p>
            <p className='ss-muted'>
              Chủ đề “Sương Sớm”: một buổi sáng sương mù giữa rừng thông, nơi cả
              nhóm nghe chung một bài.
            </p>
            <p className='ss-muted ss-small'>
              Phím tắt: <kbd>Esc</kbd> đóng hộp thoại và bảng điều khiển nhanh.
            </p>
          </div>
        )}
      </Window>
      <Confirm
        open={confirm}
        title='Đăng xuất?'
        text='Nhạc sẽ dừng và bạn quay lại màn hình khoá.'
        confirmLabel='Đăng xuất'
        onConfirm={logout}
        onClose={() => setConfirm(false)}
      />
    </>
  );
}
