import { Check, LogOut, Minus, Plus } from 'lucide-react';
import { useAuth, useBeat, useTheme } from '@/core/hooks';
import BpmSource from '../components/BpmControls';
import EqWindow from '../components/EqWindow';
import { HeartSticker, PixelHeart } from '../components/Gadgets';
import PageHero from '../components/PageHero';
import Window from '../components/Window';
import { cx, vars } from '../lib';

const BPM_MIN = 40;
const BPM_MAX = 220;

function BpmWindow() {
  const beat = useBeat();
  const set = (v: number) => beat.setBpm(v);
  return (
    <Window title='Nhịp tim (BPM)' icon='music'>
      <div className='h-stackform'>
        <BpmSource />
        <div className='h-lcd h-bpm-lcd' aria-live='off'>
          <span className='h-lcd-dim'>
            TEMPO · {beat.bpmSource === 'auto' ? 'AUTO' : 'MANUAL'}
          </span>
          <b>{String(beat.bpm).padStart(3, '0')}</b>
          <PixelHeart
            key={beat.beat}
            className={cx('h-beat-heart', beat.playing && 'is-beating')}
          />
        </div>
        <div className='h-bpm-row'>
          <button
            type='button'
            className='h-ctl'
            onClick={() => set(beat.bpm - 1)}
            aria-label='Giảm BPM'
          >
            <Minus size={18} />
          </button>
          <input
            type='range'
            className='h-range'
            min={BPM_MIN}
            max={BPM_MAX}
            value={beat.bpm}
            style={vars({
              '--p': `${((beat.bpm - BPM_MIN) / (BPM_MAX - BPM_MIN)) * 100}%`,
            })}
            onChange={(e) => set(Number(e.target.value))}
            aria-label='BPM'
          />
          <button
            type='button'
            className='h-ctl'
            onClick={() => set(beat.bpm + 1)}
            aria-label='Tăng BPM'
          >
            <Plus size={18} />
          </button>
        </div>
        <div className='h-actions h-actions--split'>
          <label className='h-bpm'>
            <span className='h-label'>BPM</span>
            <input
              type='number'
              className='h-input h-input--bpm'
              min={BPM_MIN}
              max={BPM_MAX}
              value={beat.bpm}
              onChange={(e) => set(Number(e.target.value))}
            />
          </label>
          <button type='button' className='h-btn' onClick={beat.tapTempo}>
            Tap tempo
          </button>
        </div>
        <p className='h-muted'>
          {beat.bpmSource === 'auto'
            ? 'Tự động: nhịp được dò trực tiếp từ bài đang phát. Kéo thanh, gõ Tap hoặc nhập số để chuyển sang Thủ công.'
            : 'Thủ công: nhịp do bạn đặt, dùng cho hiệu ứng sân khấu. Bấm Tự động để dò theo nhạc.'}
        </p>
      </div>
    </Window>
  );
}

export default function Settings() {
  const { themes, themeId, setTheme } = useTheme();
  const { user, logout } = useAuth();

  return (
    <div className='h-grid'>
      <PageHero
        className='h-col-12'
        title='Control Panel'
        icon='settings'
        headline={
          <>
            Tuỳ chỉnh <em>desktop</em>
            <br />
            của riêng bạn.
          </>
        }
        sub='Đổi giao diện, chỉnh nhịp và quản lý tài khoản.'
        decor={<HeartSticker className='h-hero-sticker' />}
      />

      <div className='h-col-5 h-stack'>
        <Window title='Tài khoản' icon='heart' tone='pink'>
          <div className='h-account'>
            <span className='h-avatar' aria-hidden='true'>
              {(user?.name ?? '?').slice(0, 1).toUpperCase()}
            </span>
            <div className='h-account-text'>
              <p className='h-label'>Đăng nhập với tên</p>
              <p className='h-account-name'>{user?.name}</p>
            </div>
          </div>
          <button
            type='button'
            className='h-btn h-btn--ghost h-btn--lg'
            onClick={logout}
          >
            <LogOut size={16} aria-hidden='true' /> Đăng xuất
          </button>
        </Window>
        <BpmWindow />
      </div>

      <div className='h-col-7 h-stack'>
        <EqWindow />
        <Window title='Giao diện' icon='sparkles'>
          <div className='h-themes' role='group' aria-label='Chọn giao diện'>
            {themes.map((t) => {
              const active = t.id === themeId;
              return (
                <button
                  type='button'
                  key={t.id}
                  className='h-themecard'
                  aria-pressed={active}
                  onClick={() => setTheme(t.id)}
                >
                  <span
                    className='h-themecard-preview'
                    style={{
                      background: t.preview.background,
                      color: t.preview.accent,
                      fontFamily: t.preview.fontFamily,
                    }}
                  >
                    <span className='h-themecard-aa'>Aa</span>
                    <span
                      className='h-themecard-dot'
                      style={{ background: t.preview.accent }}
                    />
                    {active && (
                      <span className='h-themecard-check'>
                        <Check size={14} strokeWidth={3} aria-hidden='true' />
                        Đang dùng
                      </span>
                    )}
                  </span>
                  <span className='h-themecard-name'>{t.name}</span>
                  <span className='h-themecard-desc'>{t.description}</span>
                </button>
              );
            })}
          </div>
        </Window>
      </div>
    </div>
  );
}
