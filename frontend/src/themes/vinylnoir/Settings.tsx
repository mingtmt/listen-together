import { Check } from 'lucide-react';
import { useAuth, useBeat, useTheme } from '@/core/hooks';
import { OnAir } from './Deck';
import { PageHead } from './ui';

export default function Settings() {
  const { themes, themeId, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const beat = useBeat();
  const since = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('vi-VN')
    : null;

  return (
    <div className='vn-spread'>
      <PageHead
        no='04'
        kicker='Colophon'
        title={
          <>
            Cài <em>đặt</em>
          </>
        }
      />

      <div className='vn-colophon'>
        <section className='vn-col vn-col--reader' aria-labelledby='vn-s1'>
          <p className='vn-side' id='vn-s1'>
            <span>I. Độc giả</span>
            <i aria-hidden />
          </p>
          <p className='vn-label'>Đăng nhập với tên</p>
          <p className='vn-reader'>{user?.name}</p>
          {since && <p className='vn-reader__since'>Thành viên từ {since}</p>}
          <button className='vn-btn vn-btn--ghost' onClick={logout}>
            Đăng xuất
          </button>
        </section>

        <section className='vn-col vn-col--tempo' aria-labelledby='vn-s3'>
          <p className='vn-side' id='vn-s3'>
            <span>II. Nhịp</span>
            <i aria-hidden />
          </p>
          <p className='vn-note'>
            Đồng hồ nhịp mô phỏng, dùng cho sân khấu và hiệu ứng beat.
          </p>
          <div className='vn-tempo'>
            <label className='vn-bpm'>
              <span className='vn-label'>BPM</span>
              <input
                type='number'
                min={40}
                max={240}
                className='vn-input vn-input--num vn-tempo__num'
                value={beat.bpm}
                onChange={(e) => beat.setBpm(Number(e.target.value))}
              />
            </label>
            <button className='vn-btn vn-btn--ghost' onClick={beat.tapTempo}>
              Tap tempo
            </button>
            <OnAir />
          </div>
          <label className='vn-field'>
            <span className='vn-label'>Trượt để chỉnh ({beat.bpm})</span>
            <input
              type='range'
              className='vn-range'
              min={60}
              max={200}
              value={Math.min(200, Math.max(60, beat.bpm))}
              style={
                {
                  '--p': `${((Math.min(200, Math.max(60, beat.bpm)) - 60) / 140) * 100}%`,
                } as React.CSSProperties
              }
              onChange={(e) => beat.setBpm(Number(e.target.value))}
            />
          </label>
        </section>

        <section className='vn-col vn-col--themes' aria-labelledby='vn-s2'>
          <p className='vn-side' id='vn-s2'>
            <span>III. Giao diện · Stylebook</span>
            <i aria-hidden />
          </p>
          <ul className='vn-themes'>
            {themes.map((t) => (
              <li key={t.id}>
                <button
                  type='button'
                  onClick={() => setTheme(t.id)}
                  aria-pressed={t.id === themeId}
                  className={`vn-theme ${t.id === themeId ? 'is-on' : ''}`}
                >
                  <span
                    className='vn-theme__swatch'
                    style={{
                      background: t.preview.background,
                      color: t.preview.accent,
                      fontFamily: t.preview.fontFamily,
                    }}
                  >
                    <span className='vn-theme__name'>{t.name}</span>
                    <i style={{ background: t.preview.accent }} aria-hidden />
                  </span>
                  <span className='vn-theme__desc'>{t.description}</span>
                  {t.id === themeId && (
                    <span className='vn-theme__on'>
                      <Check size={12} strokeWidth={2} aria-hidden /> Đang dùng
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
