import {
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime, usePlayerControls } from '@/core/hooks';

const iconBtn =
  'rounded p-2 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30';

export default function NowPlayingBar() {
  const p = usePlayerControls();
  if (!p.nowPlaying) return null;

  return (
    <div className='fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-3 py-2 backdrop-blur'>
      <div className='mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1'>
        <div className='flex min-w-0 flex-1 basis-48 items-center gap-3'>
          <img
            src={p.nowPlaying.thumbnail}
            alt=''
            className='size-10 shrink-0 rounded object-cover'
          />
          <div className='min-w-0'>
            <p className='truncate text-sm font-medium'>{p.nowPlaying.title}</p>
            <p className='truncate text-xs text-slate-500'>
              {p.nowPlaying.artist}
            </p>
          </div>
        </div>

        <div className='flex items-center'>
          <button
            className={`${iconBtn} ${p.isShuffle ? 'text-indigo-600' : ''}`}
            disabled={!p.canControl}
            onClick={p.toggleShuffle}
            title='Trộn bài'
          >
            <Shuffle size={18} />
          </button>
          <button
            className={iconBtn}
            disabled={!p.canControl}
            onClick={p.prev}
            title='Bài trước'
          >
            <SkipBack size={18} />
          </button>
          <button
            className={`${iconBtn} bg-indigo-600 text-white hover:bg-indigo-700`}
            disabled={!p.canControl}
            onClick={p.togglePlay}
            title={p.isPlaying ? 'Tạm dừng' : 'Phát'}
          >
            {p.isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <button
            className={iconBtn}
            disabled={!p.canControl}
            onClick={p.next}
            title='Bài sau'
          >
            <SkipForward size={18} />
          </button>
          <button
            className={`${iconBtn} ${p.loopMode !== 'none' ? 'text-indigo-600' : ''}`}
            disabled={!p.canControl}
            onClick={p.toggleLoop}
            title='Lặp lại'
          >
            {p.loopMode === 'one' ? (
              <Repeat1 size={18} />
            ) : (
              <Repeat size={18} />
            )}
          </button>
        </div>

        <div className='flex basis-full items-center gap-2 text-xs text-slate-500 sm:basis-auto sm:flex-1'>
          <span className='w-10 text-right tabular-nums'>
            {formatTime(p.currentTime)}
          </span>
          <input
            type='range'
            min={0}
            max={100}
            step={0.1}
            value={p.progress}
            disabled={!p.canControl}
            onChange={(e) => p.seekPercent(parseFloat(e.target.value))}
            className='min-w-0 flex-1'
            aria-label='Tiến trình'
          />
          <span className='w-10 tabular-nums'>{formatTime(p.duration)}</span>
          <button className={iconBtn} onClick={p.toggleMute} title='Tắt tiếng'>
            {p.muted || p.volume === 0 ? (
              <VolumeX size={18} />
            ) : (
              <Volume2 size={18} />
            )}
          </button>
          <input
            type='range'
            min={0}
            max={100}
            value={p.muted ? 0 : p.volume}
            onChange={(e) => p.setVolume(parseInt(e.target.value))}
            className='hidden w-20 sm:block'
            aria-label='Âm lượng'
          />
        </div>
      </div>
      {!p.canControl && (
        <p className='mt-1 text-center text-xs text-slate-500'>
          Bạn là người nghe: chỉ chủ phòng điều khiển được nhạc.
        </p>
      )}
    </div>
  );
}
