import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Crown,
  Ear,
  Share2,
  Trash2,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  trackTitle,
  useBeat,
  useBreakpoint,
  useLibrary,
  usePlayerControls,
  usePlaylists,
  useRoom,
} from '@/core/hooks';
import { BeatFxLayer, ChillView, StageView } from '@/experiences';
import type { RoomMode } from '@/types';
import BpmSource from '../components/BpmControls';
import EqWindow from '../components/EqWindow';
import { Cassette } from '../components/Gadgets';
import { LoadingBar } from '../components/Meters';
import { AudioUnlockPrompt } from '../components/Notices';
import PlayerFull from '../components/PlayerFull';
import QueueList from '../components/QueueList';
import { SpectrumWindow } from '../components/SpectrumWindow';
import Window from '../components/Window';
import { ACCENT, PALETTE, cx, copyText } from '../lib';

const MODES: { id: RoomMode; label: string; hint: string }[] = [
  { id: 'classic', label: 'Cổ điển', hint: 'Trình phát HaruPlayer' },
  { id: 'stage', label: 'Sân khấu', hint: 'Hiệu ứng theo nhịp' },
  { id: 'chill', label: 'Thư giãn', hint: 'Hình nền & âm thanh' },
];

type Copied = 'code' | 'link' | null;

export default function Room() {
  const { id } = useParams();
  const room = useRoom(id);
  const player = usePlayerControls();
  const { tracks } = useLibrary();
  const { playlists } = usePlaylists();
  const beat = useBeat();
  const breakpoint = useBreakpoint();
  const [loading, setLoading] = useState(false);
  const [showFx, setShowFx] = useState(false);
  const [copied, setCopied] = useState<Copied>(null);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async (what: Exclude<Copied, null>) => {
    const ok = await copyText(
      what === 'code' ? room.roomId : window.location.href
    );
    if (ok) setCopied(what);
  };

  return (
    <div className='h-grid'>
      <AudioUnlockPrompt inline className='h-col-12' />
      <Window
        className='h-col-12 h-roomhead'
        title={`Phòng: ${room.roomName || '...'}`}
        icon='users'
        tone='pink'
        bodyClassName='h-roomhead-body'
      >
        <div className='h-roomhead-main'>
          <h1 className='h-headline h-headline--lg'>
            {room.roomName || '...'}
          </h1>
          <div className='h-roomhead-meta'>
            <span className='h-code' aria-label='Mã phòng'>
              #{room.roomId}
            </span>
            <span
              className='h-led-chip'
              data-on={room.isConnected}
              role='status'
            >
              {room.isConnected ? (
                <Wifi size={14} aria-hidden='true' />
              ) : (
                <WifiOff size={14} aria-hidden='true' />
              )}
              {room.isConnected ? 'Đã kết nối' : 'Đang kết nối...'}
            </span>
            <span className={cx('h-badge', room.isOwner && 'h-badge--owner')}>
              {room.isOwner ? (
                <Crown size={13} aria-hidden='true' />
              ) : (
                <Ear size={13} aria-hidden='true' />
              )}
              {room.isOwner ? 'Bạn là chủ phòng' : 'Bạn là người nghe'}
            </span>
            {room.memberCount !== null && (
              <span className='h-badge'>
                <Users size={13} aria-hidden='true' /> {room.memberCount} người
              </span>
            )}
          </div>
        </div>
        <div className='h-actions'>
          <button
            type='button'
            className='h-btn h-btn--ghost'
            onClick={() => copy('code')}
          >
            {copied === 'code' ? (
              <Check size={15} aria-hidden='true' />
            ) : (
              <Copy size={15} aria-hidden='true' />
            )}
            {copied === 'code' ? 'Đã chép mã!' : 'Chép mã phòng'}
          </button>
          <button type='button' className='h-btn' onClick={() => copy('link')}>
            {copied === 'link' ? (
              <Check size={15} aria-hidden='true' />
            ) : (
              <Share2 size={15} aria-hidden='true' />
            )}
            {copied === 'link' ? 'Đã chép link!' : 'Sao chép link mời'}
          </button>
        </div>
      </Window>

      <div className='h-col-12 h-modebar'>
        <div className='h-modes' role='group' aria-label='Chế độ phòng'>
          {MODES.map((m) => (
            <button
              type='button'
              key={m.id}
              className='h-mode'
              aria-pressed={room.mode === m.id}
              onClick={() => room.setMode(m.id)}
              title={m.hint}
            >
              {m.label}
            </button>
          ))}
        </div>
        {room.mode === 'stage' && (
          <div className='h-stagetools'>
            <label className='h-fav'>
              <input
                type='checkbox'
                checked={showFx}
                onChange={(e) => setShowFx(e.target.checked)}
              />
              <span className='h-fav-box'>Hiệu ứng beat</span>
            </label>
            <BpmSource />
            <label className='h-bpm'>
              <span className='h-label'>BPM</span>
              <input
                type='number'
                className='h-input h-input--bpm'
                min={40}
                max={220}
                value={beat.bpm}
                onChange={(e) => beat.setBpm(Number(e.target.value))}
              />
            </label>
            <button
              type='button'
              className='h-btn h-btn--ghost h-btn--sm'
              onClick={beat.tapTempo}
            >
              Tap
            </button>
          </div>
        )}
      </div>

      {room.mode !== 'classic' && (
        <Window
          className='h-col-12'
          title={room.mode === 'stage' ? 'Sân khấu.exe' : 'Thư giãn.exe'}
          icon='sparkles'
          bodyClassName='h-exp-body'
        >
          <div className='h-exp'>
            <Suspense fallback={<LoadingBar label='Đang tải hiệu ứng...' />}>
              {room.mode === 'stage' ? (
                <StageView accent={ACCENT} palette={PALETTE} />
              ) : (
                <ChillView accent={ACCENT} palette={PALETTE} />
              )}
              {showFx && room.mode === 'stage' && (
                <BeatFxLayer accent={ACCENT} />
              )}
            </Suspense>
          </div>
        </Window>
      )}

      <div className='h-col-7 h-stack'>
        <PlayerFull />
        {room.mode === 'classic' && <SpectrumWindow />}
      </div>

      <div className='h-col-5 h-stack'>
        <Window
          title={`Hàng chờ (${player.queue.length})`}
          icon='list'
          actions={
            room.isOwner && player.queue.length > 0 ? (
              <button
                type='button'
                className='h-btn h-btn--ghost h-btn--sm'
                onClick={player.clearQueue}
              >
                <Trash2 size={13} aria-hidden='true' /> Xoá tất cả
              </button>
            ) : undefined
          }
          bodyClassName='h-queue-body'
        >
          <QueueList
            removable
            maxHeight='22rem'
            emptyText={
              room.isOwner
                ? 'Chưa có nhạc. Nạp playlist hoặc thêm bài từ thư viện bên dưới.'
                : 'Chủ phòng chưa thêm nhạc.'
            }
          />
        </Window>

        {room.isOwner && (
          <Window title='Thêm nhạc (chủ phòng)' icon='plus' tone='pink'>
            <div className='h-stackform'>
              <label className='h-field'>
                <span className='h-label'>Nạp playlist</span>
                <select
                  className='h-select'
                  value=''
                  disabled={loading}
                  onChange={async (e) => {
                    if (!e.target.value) return;
                    setLoading(true);
                    await room.loadPlaylist(e.target.value);
                    setLoading(false);
                  }}
                >
                  <option value=''>
                    {loading
                      ? 'Đang nạp...'
                      : 'Nạp playlist (thay hàng chờ)...'}
                  </option>
                  {playlists.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.trackIds.length})
                    </option>
                  ))}
                </select>
              </label>
              <p className='h-label'>Bài trong thư viện</p>
              {tracks.length === 0 ? (
                <div className='h-empty h-empty--sm'>
                  <Cassette
                    label='Trống'
                    color='#b9a8ff'
                    className='h-empty-tape'
                  />
                  <p>Thư viện của bạn đang trống.</p>
                </div>
              ) : (
                <ul className='h-rows h-rows--scroll'>
                  {tracks.map((t) => (
                    <li key={t.id} className='h-row h-row--line'>
                      <span className='h-row-title h-row-title--grow'>
                        {trackTitle(t)}
                      </span>
                      <button
                        type='button'
                        className='h-btn h-btn--ghost h-btn--sm'
                        onClick={() => room.addTrack(t)}
                        aria-label={`Thêm ${trackTitle(t)} vào hàng chờ`}
                      >
                        + Thêm
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Window>
        )}

        <EqWindow collapsible defaultCollapsed={breakpoint === 'mobile'} />
      </div>
    </div>
  );
}
