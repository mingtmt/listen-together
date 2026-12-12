import { Suspense, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Crown,
  Headphones,
  ListMusic,
  Minus,
  Mountain,
  Plus,
  SlidersVertical,
  Sparkles,
  Tent,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  formatTime,
  trackTitle,
  useBeat,
  useLibrary,
  usePlayerControls,
  usePlaylists,
  useRoom,
} from '@/core/hooks';
import { BeatFxLayer, ChillView, StageView } from '@/experiences';
import type { RoomMode } from '@/types';
import EqPanel from '../parts/EqPanel';
import { Btn, Card, Confirm, Empty, Ring, Spinner } from '../parts/ui';
import { cx } from '../parts/cx';

const MODES: { id: RoomMode; label: string; icon: typeof Mountain }[] = [
  { id: 'classic', label: 'Desktop', icon: Mountain },
  { id: 'stage', label: 'Sân khấu', icon: Sparkles },
  { id: 'chill', label: 'Góc chill', icon: Tent },
];

const ACCENT = '#9fb2ee';
const PALETTE = ['#9fb2ee', '#c9d3e6', '#7b98bf', '#f3e7c9'];

function AddMusic({ room }: { room: ReturnType<typeof useRoom> }) {
  const { tracks } = useLibrary();
  const { playlists } = usePlaylists();
  const [loading, setLoading] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const shown = tracks
    .filter(
      (t) =>
        !q.trim() ||
        trackTitle(t).toLowerCase().includes(q.trim().toLowerCase())
    )
    .slice(0, 50);

  return (
    <Card className='ss-roomcol'>
      <p className='ss-card__title'>
        <Plus size={15} aria-hidden /> Thêm nhạc
      </p>
      {playlists.length > 0 && (
        <>
          <p className='ss-section-label'>Nạp playlist (thay hàng chờ)</p>
          <div className='ss-chips'>
            {playlists.map((p) => (
              <button
                key={p.id}
                type='button'
                className='ss-chip'
                disabled={!!loading || !p.trackIds.length}
                onClick={async () => {
                  setLoading(p.id);
                  try {
                    await room.loadPlaylist(p.id);
                  } finally {
                    setLoading(null);
                  }
                }}
              >
                <span aria-hidden>{p.cover?.emoji ?? '🎵'}</span> {p.name}
                <small>
                  {loading === p.id ? 'đang nạp…' : p.trackIds.length}
                </small>
              </button>
            ))}
          </div>
        </>
      )}
      <p className='ss-section-label'>Từ thư viện</p>
      <label className='ss-urlbar ss-urlbar--sm'>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder='Tìm bài…'
          aria-label='Tìm bài trong thư viện'
        />
      </label>
      {tracks.length === 0 ? (
        <p className='ss-muted ss-small'>Thư viện của bạn đang trống.</p>
      ) : (
        <ul className='ss-tracks ss-tracks--compact ss-scroll'>
          {shown.map((t) => (
            <li key={t.id} className='ss-track'>
              <img
                className='ss-track__art'
                src={t.thumbnail}
                alt=''
                loading='lazy'
              />
              <div className='ss-track__meta'>
                <p className='ss-track__title'>{trackTitle(t)}</p>
              </div>
              <Btn
                icon
                variant='ghost'
                title='Thêm vào hàng chờ'
                onClick={() => room.addTrack(t)}
              >
                <Plus size={15} />
              </Btn>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Room() {
  const { id } = useParams();
  const room = useRoom(id);
  const player = usePlayerControls();
  const beat = useBeat();
  const [copied, setCopied] = useState(false);
  const [fx, setFx] = useState(true);
  const [eqOpen, setEqOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the code is visible anyway */
    }
  };

  const np = player.nowPlaying;

  return (
    <div className='ss-room'>
      {/* header chip */}
      <div className='ss-roomhead'>
        <span
          className={cx('ss-roomhead__conn', room.isConnected && 'is-on')}
          title={room.isConnected ? 'Đã kết nối' : 'Đang kết nối…'}
        >
          {room.isConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
        </span>
        <div className='ss-roomhead__text'>
          <h1>{room.roomName || 'Đang vào phòng…'}</h1>
          <p>
            {room.isOwner ? (
              <>
                <Crown size={12} aria-hidden /> Bạn là chủ phòng
              </>
            ) : (
              <>
                <Headphones size={12} aria-hidden /> Bạn đang nghe cùng
                {room.roomOwner ? ` ${room.roomOwner}` : ''}
              </>
            )}
          </p>
        </div>
        <button
          type='button'
          className='ss-roomhead__code'
          onClick={copyInvite}
          title='Sao chép link mời'
        >
          <span className='ss-mono'>#{room.roomId}</span>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span className='sr-only'>
            {copied ? 'Đã sao chép link mời' : 'Sao chép link mời'}
          </span>
        </button>
      </div>

      {/* big clock */}
      <div className='ss-bigclock'>
        <p
          className='ss-bigclock__time tabular-nums'
          aria-label={`Đã phát ${formatTime(player.currentTime)}`}
        >
          {formatTime(player.currentTime)}
        </p>
        <p className='ss-bigclock__title'>
          {np
            ? np.title
            : room.isOwner
              ? 'Thêm nhạc để bắt đầu'
              : 'Chờ chủ phòng chọn nhạc'}
        </p>
        <div className='ss-rings'>
          <Ring
            value={player.progress}
            label='Tiến độ'
            sub={`${Math.round(player.progress)}%`}
          />
          <Ring
            value={player.muted ? 0 : player.volume}
            label='Âm lượng'
            sub={player.muted ? 'tắt' : `${player.volume}%`}
          />
          <Ring
            value={(beat.bpm / 200) * 100}
            label='BPM'
            sub={`${beat.bpm}`}
          />
        </div>
      </div>

      {/* mode switch */}
      <div className='ss-modebar'>
        <div
          className='ss-segmented ss-segmented--lg'
          role='group'
          aria-label='Chế độ phòng'
        >
          {MODES.map((m) => (
            <button
              key={m.id}
              type='button'
              aria-pressed={room.mode === m.id}
              className={cx(room.mode === m.id && 'is-on')}
              onClick={() => room.setMode(m.id)}
            >
              <m.icon size={15} aria-hidden /> {m.label}
            </button>
          ))}
        </div>
        <button
          type='button'
          className={cx('ss-chip', eqOpen && 'is-on')}
          aria-pressed={eqOpen}
          aria-controls='ss-room-eq'
          onClick={() => setEqOpen((o) => !o)}
        >
          <SlidersVertical size={14} aria-hidden /> Equalizer
        </button>
        {room.mode === 'stage' && (
          <div className='ss-bpm' role='group' aria-label='Nhịp'>
            <Btn
              icon
              variant='ghost'
              title='Giảm BPM'
              onClick={() => beat.setBpm(beat.bpm - 1)}
            >
              <Minus size={14} />
            </Btn>
            <span className='ss-bpm__val tabular-nums'>{beat.bpm} BPM</span>
            <Btn
              icon
              variant='ghost'
              title='Tăng BPM'
              onClick={() => beat.setBpm(beat.bpm + 1)}
            >
              <Plus size={14} />
            </Btn>
            <Btn onClick={beat.tapTempo} title='Gõ theo nhịp để đo BPM'>
              Tap
            </Btn>
            <button
              type='button'
              className={cx('ss-chip', beat.bpmSource === 'auto' && 'is-on')}
              aria-pressed={beat.bpmSource === 'auto'}
              title='Tự đo nhịp từ âm thanh'
              onClick={() =>
                beat.setBpmSource(beat.bpmSource === 'auto' ? 'manual' : 'auto')
              }
            >
              Tự động
            </button>
            <button
              type='button'
              className={cx('ss-chip', fx && 'is-on')}
              aria-pressed={fx}
              onClick={() => setFx((f) => !f)}
            >
              <Sparkles size={13} aria-hidden /> Hiệu ứng nhịp
            </button>
          </div>
        )}
      </div>

      {eqOpen && (
        <div className='ss-roomeq' id='ss-room-eq'>
          <Card>
            <EqPanel compact />
          </Card>
        </div>
      )}

      {room.mode !== 'classic' && (
        <div className='ss-stageframe'>
          <Suspense fallback={<Spinner label='Đang dựng cảnh…' />}>
            {room.mode === 'stage' ? (
              <StageView accent={ACCENT} palette={PALETTE} />
            ) : (
              <ChillView accent={ACCENT} />
            )}
            {fx && room.mode === 'stage' && <BeatFxLayer accent={ACCENT} />}
          </Suspense>
        </div>
      )}

      {/* queue + add */}
      <div className={cx('ss-roomgrid', room.isOwner && 'has-add')}>
        <Card className='ss-roomcol'>
          <div className='ss-card__head'>
            <p className='ss-card__title'>
              <ListMusic size={15} aria-hidden /> Hàng chờ{' '}
              <span className='ss-muted'>({player.queue.length})</span>
            </p>
            {room.isOwner && player.queue.length > 0 && (
              <Btn variant='ghost' onClick={() => setConfirmClear(true)}>
                <Trash2 size={14} /> Xoá hết
              </Btn>
            )}
          </div>
          {player.queue.length === 0 ? (
            <Empty
              icon={<ListMusic size={28} />}
              title='Hàng chờ trống'
              text={
                room.isOwner
                  ? 'Nạp một playlist hoặc thêm bài từ thư viện.'
                  : 'Chủ phòng chưa thêm nhạc.'
              }
            />
          ) : (
            <ol className='ss-tracks ss-tracks--compact ss-scroll'>
              {player.queue.map((q, i) => (
                <li
                  key={`${q.id}-${i}`}
                  className={cx(
                    'ss-track',
                    i === player.currentIdx && 'is-playing'
                  )}
                >
                  <img
                    className='ss-track__art'
                    src={q.thumbnail}
                    alt=''
                    loading='lazy'
                  />
                  <button
                    type='button'
                    className='ss-track__meta ss-track__meta--btn'
                    disabled={!room.canControl}
                    onClick={() => player.playIndex(i)}
                  >
                    <span className='ss-track__title'>
                      {i === player.currentIdx && (
                        <span className='ss-eq' aria-label='Đang phát'>
                          <i />
                          <i />
                          <i />
                        </span>
                      )}
                      {q.title}
                    </span>
                    <span className='ss-track__sub'>{q.artist}</span>
                  </button>
                  {room.canControl && (
                    <Btn
                      icon
                      variant='ghost'
                      title='Bỏ khỏi hàng chờ'
                      onClick={() => player.removeIndex(i)}
                    >
                      <X size={14} />
                    </Btn>
                  )}
                </li>
              ))}
            </ol>
          )}
        </Card>
        {room.isOwner && <AddMusic room={room} />}
      </div>

      <Confirm
        open={confirmClear}
        title='Xoá cả hàng chờ?'
        text='Mọi người trong phòng sẽ dừng nghe.'
        confirmLabel='Xoá hết'
        onConfirm={player.clearQueue}
        onClose={() => setConfirmClear(false)}
      />
    </div>
  );
}
