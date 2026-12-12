import { Suspense, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Trash2, X } from 'lucide-react';
import {
  trackTitle,
  useBeat,
  useLibrary,
  usePlayerControls,
  usePlaylists,
  useRoom,
} from '@/core/hooks';
import { BeatFxLayer, ChillView, StageView } from '@/experiences';
import type { RoomMode } from '@/types';
import AudioUnlockPrompt from './AudioUnlockPrompt';
import EqPanel from './EqPanel';
import SpectrumBars from './SpectrumBars';
import { btn, btnGhost, card, errorBox, input } from './styles';

const MODES: { id: RoomMode; label: string }[] = [
  { id: 'classic', label: 'Cổ điển' },
  { id: 'stage', label: 'Sân khấu' },
  { id: 'chill', label: 'Thư giãn' },
];

export default function Room() {
  const { id } = useParams();
  const room = useRoom(id);
  const player = usePlayerControls();
  const { tracks } = useLibrary();
  const { playlists } = usePlaylists();
  const beat = useBeat();
  const [loading, setLoading] = useState(false);
  const [showFx, setShowFx] = useState(false);

  return (
    <div className='flex flex-col gap-4'>
      <AudioUnlockPrompt />
      {player.trackError && <p className={errorBox}>{player.trackError}</p>}

      <div className={`${card} flex flex-wrap items-center gap-3`}>
        <div className='min-w-0 flex-1'>
          <h1 className='truncate text-xl font-bold'>
            {room.roomName || '...'}
          </h1>
          <p className='text-sm text-slate-500'>
            Mã phòng: <span className='font-mono'>{room.roomId}</span> ·{' '}
            {room.isConnected ? 'Đã kết nối' : 'Đang kết nối...'} ·{' '}
            {room.isOwner ? 'Bạn là chủ phòng' : 'Bạn là người nghe'}
            {room.memberCount !== null && ` · ${room.memberCount} người`}
          </p>
        </div>
        <button
          className={btnGhost}
          onClick={() => navigator.clipboard.writeText(window.location.href)}
        >
          Sao chép link mời
        </button>
      </div>

      <div className='flex flex-wrap items-center gap-2'>
        {MODES.map((m) => (
          <button
            key={m.id}
            className={room.mode === m.id ? btn : btnGhost}
            onClick={() => room.setMode(m.id)}
          >
            {m.label}
          </button>
        ))}
        {room.mode === 'stage' && (
          <>
            <label className='ml-2 flex items-center gap-1 text-sm'>
              <input
                type='checkbox'
                checked={showFx}
                onChange={(e) => setShowFx(e.target.checked)}
              />
              Hiệu ứng beat
            </label>
            <label className='flex items-center gap-1 text-sm'>
              BPM
              <input
                type='number'
                className='w-16 rounded border border-slate-300 px-1 py-0.5'
                value={beat.bpm}
                onChange={(e) => beat.setBpm(Number(e.target.value))}
              />
            </label>
            <button className={btnGhost} onClick={beat.tapTempo}>
              Tap
            </button>
            <button
              className={btnGhost}
              onClick={() =>
                beat.setBpmSource(beat.bpmSource === 'auto' ? 'manual' : 'auto')
              }
              title='Tự động: nhịp lấy từ âm thanh thật'
            >
              Nhịp: {beat.bpmSource === 'auto' ? 'tự động' : 'thủ công'}
            </button>
          </>
        )}
      </div>

      {room.mode !== 'classic' && (
        <div className='relative'>
          <Suspense fallback={<p className='text-slate-500'>Đang tải...</p>}>
            {room.mode === 'stage' ? <StageView /> : <ChillView />}
            {showFx && room.mode === 'stage' && <BeatFxLayer />}
          </Suspense>
        </div>
      )}

      <SpectrumBars />
      <EqPanel />

      <section className={card}>
        <div className='mb-3 flex items-center justify-between'>
          <h2 className='font-semibold'>Hàng chờ ({player.queue.length})</h2>
          {room.isOwner && player.queue.length > 0 && (
            <button className={btnGhost} onClick={player.clearQueue}>
              <Trash2 size={14} /> Xoá tất cả
            </button>
          )}
        </div>
        {player.queue.length === 0 ? (
          <p className='text-sm text-slate-500'>
            {room.isOwner
              ? 'Chưa có nhạc. Nạp playlist hoặc thêm bài từ thư viện bên dưới.'
              : 'Chủ phòng chưa thêm nhạc.'}
          </p>
        ) : (
          <ul className='flex flex-col gap-1'>
            {player.queue.map((q, i) => (
              <li
                key={`${q.id}-${i}`}
                className={`flex items-center gap-3 rounded p-2 ${i === player.currentIdx ? 'bg-indigo-50' : ''}`}
              >
                <img
                  src={q.thumbnail}
                  alt=''
                  className='h-10 w-16 rounded object-cover'
                />
                <button
                  className='min-w-0 flex-1 truncate text-left disabled:cursor-default'
                  disabled={!room.canControl}
                  onClick={() => player.playIndex(i)}
                >
                  {q.title}
                </button>
                {room.canControl && (
                  <button
                    className={btnGhost}
                    onClick={() => player.removeIndex(i)}
                    title='Xoá'
                  >
                    <X size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {room.isOwner && (
        <section className={`${card} flex flex-col gap-3`}>
          <h2 className='font-semibold'>Thêm nhạc (chủ phòng)</h2>
          <div className='flex flex-wrap gap-2'>
            <select
              className={`${input} max-w-xs`}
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
                {loading ? 'Đang nạp...' : 'Nạp playlist (thay hàng chờ)...'}
              </option>
              {playlists.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.trackIds.length})
                </option>
              ))}
            </select>
          </div>
          <ul className='flex max-h-64 flex-col gap-1 overflow-y-auto'>
            {tracks.length === 0 && (
              <li className='text-sm text-slate-500'>
                Thư viện của bạn đang trống.
              </li>
            )}
            {tracks.map((t) => (
              <li key={t.id} className='flex items-center gap-2'>
                <span className='min-w-0 flex-1 truncate text-sm'>
                  {trackTitle(t)}
                </span>
                <button className={btnGhost} onClick={() => room.addTrack(t)}>
                  + Thêm
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
