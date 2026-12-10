import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  BellOff,
  Gauge,
  ListMusic,
  Music2,
  Pause,
  Play,
  Power,
  Repeat,
  Repeat1,
  Settings2,
  Shuffle,
  SkipBack,
  SkipForward,
  Timer,
  UsersRound,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime, useAuth, useBeat, usePlayerControls } from '@/core/hooks';
import { subscribeFrame } from '@/core/hooks/useBeat';
import { useRoomStore } from '@/stores/useRoomStore';
import { Btn, Confirm, QuickToggle, Slider } from '../parts/ui';
import { cx } from '../parts/cx';

const LOOP_LABEL = { none: 'Tắt', all: 'Cả hàng chờ', one: 'Một bài' } as const;

/** A stat row: icon, bar, value (like the desktop's system-monitor widget). */
function StatBar({
  icon,
  label,
  pct,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  pct: number;
  value: string;
}) {
  return (
    <div className='ss-stat' title={label}>
      <span className='ss-stat__icon' aria-hidden>
        {icon}
      </span>
      <span
        className='ss-stat__track'
        role='meter'
        aria-label={label}
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span
          className='ss-stat__fill'
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </span>
      <span className='ss-stat__value'>{value}</span>
    </div>
  );
}

/** Live beat-energy bar, updated per frame without re-rendering React. */
function EnergyBar() {
  const fill = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let smooth = 0;
    return subscribeFrame((s) => {
      smooth += ((s.playing ? s.energy : 0) - smooth) * 0.2;
      const pct = Math.round(smooth * 100);
      if (fill.current) fill.current.style.width = `${pct}%`;
      if (text.current) text.current.textContent = `${pct}%`;
    });
  }, []);
  return (
    <div className='ss-stat' title='Năng lượng nhịp'>
      <span className='ss-stat__icon' aria-hidden>
        <Activity size={15} />
      </span>
      <span className='ss-stat__track' aria-hidden>
        <span ref={fill} className='ss-stat__fill ss-stat__fill--live' />
      </span>
      <span ref={text} className='ss-stat__value' aria-hidden>
        0%
      </span>
    </div>
  );
}

export function MediaCard() {
  const p = usePlayerControls();
  const np = p.nowPlaying;
  return (
    <section className='ss-card ss-media' aria-label='Đang phát'>
      {np ? (
        <>
          <div className='ss-media__row'>
            <img className='ss-media__art' src={np.thumbnail} alt='' />
            <div className='ss-media__meta'>
              <p className='ss-media__title' title={np.title}>
                {np.title}
              </p>
              <p className='ss-media__artist'>{np.artist || 'YouTube'}</p>
            </div>
          </div>
          <div className='ss-media__controls'>
            <Btn
              icon
              variant='ghost'
              title='Bài trước'
              disabled={!p.canControl}
              onClick={p.prev}
            >
              <SkipBack size={17} />
            </Btn>
            <Btn
              icon
              variant='accent'
              className='ss-media__play'
              title={p.isPlaying ? 'Tạm dừng' : 'Phát'}
              disabled={!p.canControl}
              onClick={p.togglePlay}
            >
              {p.isPlaying ? <Pause size={18} /> : <Play size={18} />}
            </Btn>
            <Btn
              icon
              variant='ghost'
              title='Bài sau'
              disabled={!p.canControl}
              onClick={p.next}
            >
              <SkipForward size={17} />
            </Btn>
          </div>
          <div className='ss-media__seek'>
            <span>{formatTime(p.currentTime)}</span>
            <Slider
              label='Tiến trình'
              value={p.progress}
              step={0.1}
              disabled={!p.canControl}
              onChange={p.seekPercent}
            />
            <span>{formatTime(p.duration)}</span>
          </div>
        </>
      ) : (
        <div className='ss-media__idle'>
          <span className='ss-media__idle-icon'>
            <Music2 size={20} />
          </span>
          <div>
            <p className='ss-media__title'>Chưa phát bài nào</p>
            <p className='ss-media__artist'>
              Mở <Link to='/library'>Thư viện</Link> để chọn nhạc
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

/** The right-hand column of widgets (a slide-down sheet on small screens). */
export default function QuickPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const p = usePlayerControls();
  const { bpm } = useBeat();
  const inRoom = useRoomStore((s) => s.isInRoom);
  const roomName = useRoomStore((s) => s.roomName);
  const roomId = useRoomStore((s) => s.roomId);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const LoopIcon = p.loopMode === 'one' ? Repeat1 : Repeat;
  const notices: string[] = [];
  if (inRoom && !p.canControl)
    notices.push(
      `Bạn đang nghe cùng phòng “${roomName || roomId}”. Chỉ chủ phòng điều khiển được nhạc.`
    );
  if (inRoom && p.canControl)
    notices.push(
      `Bạn là chủ phòng “${roomName || roomId}”. Mọi người nghe theo bạn.`
    );

  return (
    <>
      <div
        className={cx('ss-panel-scrim', open && 'is-open')}
        onClick={onClose}
        aria-hidden
      />
      <aside
        id='ss-quick-panel'
        className={cx('ss-panel', open && 'is-open')}
        aria-label='Bảng điều khiển nhanh'
      >
        {/* session row */}
        <section className='ss-card ss-session'>
          <span className='ss-avatar' aria-hidden>
            {user?.name.slice(0, 1).toUpperCase()}
          </span>
          <div className='ss-session__who'>
            <p className='ss-session__name'>{user?.name}</p>
            <p className='ss-session__sub'>
              {inRoom ? `Phòng #${roomId}` : 'Nghe một mình'}
            </p>
          </div>
          <Btn
            icon
            variant='ghost'
            title='Cài đặt'
            onClick={() => navigate('/settings')}
          >
            <Settings2 size={16} />
          </Btn>
          <Btn
            icon
            variant='ghost'
            title='Đăng xuất'
            onClick={() => setConfirmLogout(true)}
          >
            <Power size={16} />
          </Btn>
        </section>

        {/* toggles */}
        <section className='ss-card ss-toggles' aria-label='Tuỳ chọn phát'>
          <QuickToggle
            icon={<Shuffle size={16} />}
            label='Trộn bài'
            sub={p.isShuffle ? 'Bật' : 'Tắt'}
            active={p.isShuffle}
            disabled={!p.canControl}
            onClick={p.toggleShuffle}
          />
          <QuickToggle
            icon={<LoopIcon size={16} />}
            label='Lặp lại'
            sub={LOOP_LABEL[p.loopMode]}
            active={p.loopMode !== 'none'}
            disabled={!p.canControl}
            onClick={p.toggleLoop}
          />
          <QuickToggle
            icon={p.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            label='Tắt tiếng'
            sub={p.muted ? 'Đang tắt' : 'Đang mở'}
            active={p.muted}
            onClick={p.toggleMute}
          />
          <QuickToggle
            icon={<UsersRound size={16} />}
            label={inRoom ? 'Trong phòng' : 'Phòng'}
            sub={inRoom ? `#${roomId}` : 'Nghe cùng nhau'}
            active={inRoom}
            onClick={() => navigate(inRoom ? `/room/${roomId}` : '/rooms')}
          />
        </section>

        {/* sliders */}
        <section className='ss-card ss-sliders' aria-label='Âm lượng'>
          <div className='ss-sliders__row'>
            <Btn
              icon
              variant='ghost'
              title={p.muted ? 'Bật tiếng' : 'Tắt tiếng'}
              onClick={p.toggleMute}
            >
              {p.muted || p.volume === 0 ? (
                <VolumeX size={16} />
              ) : (
                <Volume2 size={16} />
              )}
            </Btn>
            <Slider
              label='Âm lượng'
              value={p.muted ? 0 : p.volume}
              onChange={p.setVolume}
            />
          </div>
        </section>

        {/* monitor */}
        <section className='ss-card ss-monitor' aria-label='Thông số'>
          <StatBar
            icon={<Timer size={15} />}
            label='Tiến độ bài'
            pct={p.progress}
            value={`${Math.round(p.progress)}%`}
          />
          <StatBar
            icon={<ListMusic size={15} />}
            label='Vị trí hàng chờ'
            pct={
              p.queue.length ? ((p.currentIdx + 1) / p.queue.length) * 100 : 0
            }
            value={
              p.queue.length ? `${p.currentIdx + 1}/${p.queue.length}` : '0'
            }
          />
          <StatBar
            icon={<Gauge size={15} />}
            label='Nhịp (BPM)'
            pct={(bpm / 200) * 100}
            value={`${bpm}`}
          />
          <EnergyBar />
        </section>

        <MediaCard />

        {/* notifications */}
        <section
          className={cx('ss-card ss-notices', !notices.length && 'is-empty')}
          aria-label='Thông báo'
        >
          {notices.length ? (
            <ul>
              {notices.map((n) => (
                <li key={n}>
                  <Bell size={15} aria-hidden /> <span>{n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <BellOff size={30} strokeWidth={1.6} aria-hidden />
              <p>Không có thông báo</p>
            </>
          )}
        </section>
      </aside>

      <Confirm
        open={confirmLogout}
        title='Đăng xuất?'
        text='Nhạc sẽ dừng và bạn quay lại màn hình khoá.'
        confirmLabel='Đăng xuất'
        onConfirm={logout}
        onClose={() => setConfirmLogout(false)}
      />
    </>
  );
}
