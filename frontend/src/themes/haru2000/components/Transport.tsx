import {
  Heart,
  Lock,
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
import { cx, vars } from '../lib';

/** shuffle / prev / play / next / loop. `compact` keeps only prev/play/next. */
export function Transport({ compact = false }: { compact?: boolean }) {
  const p = usePlayerControls();
  const off = !p.canControl;
  const idle = off || !p.nowPlaying;

  return (
    <div className={cx('h-ctrls', compact && 'h-ctrls--compact')}>
      {!compact && (
        <button
          type='button'
          className='h-ctl'
          data-on={p.isShuffle}
          aria-pressed={p.isShuffle}
          disabled={off}
          onClick={p.toggleShuffle}
          aria-label='Trộn bài'
          title='Trộn bài'
        >
          <Shuffle size={20} />
        </button>
      )}
      <button
        type='button'
        className='h-ctl'
        disabled={idle}
        onClick={p.prev}
        aria-label='Bài trước'
        title='Bài trước'
      >
        <SkipBack size={20} fill='currentColor' />
      </button>
      <button
        type='button'
        className='h-play'
        disabled={idle}
        onClick={p.togglePlay}
        aria-label={p.isPlaying ? 'Tạm dừng' : 'Phát'}
        title={p.isPlaying ? 'Tạm dừng' : 'Phát'}
      >
        {p.isPlaying ? (
          <Pause size={compact ? 20 : 26} fill='currentColor' />
        ) : (
          <Play size={compact ? 20 : 26} fill='currentColor' />
        )}
      </button>
      <button
        type='button'
        className='h-ctl'
        disabled={idle}
        onClick={p.next}
        aria-label='Bài sau'
        title='Bài sau'
      >
        <SkipForward size={20} fill='currentColor' />
      </button>
      {!compact && (
        <button
          type='button'
          className='h-ctl'
          data-on={p.loopMode !== 'none'}
          aria-pressed={p.loopMode !== 'none'}
          disabled={off}
          onClick={p.toggleLoop}
          aria-label={
            p.loopMode === 'one'
              ? 'Lặp lại một bài'
              : p.loopMode === 'all'
                ? 'Lặp lại tất cả'
                : 'Lặp lại'
          }
          title='Lặp lại'
        >
          {p.loopMode === 'one' ? <Repeat1 size={20} /> : <Repeat size={20} />}
        </button>
      )}
    </div>
  );
}

/** 01:23 ---o--- 03:45 */
export function SeekBar() {
  const p = usePlayerControls();
  return (
    <div className='h-seek'>
      <span className='h-time'>{formatTime(p.currentTime)}</span>
      <input
        type='range'
        className='h-range'
        min={0}
        max={100}
        step={0.1}
        value={p.progress}
        style={vars({ '--p': `${p.progress}%` })}
        disabled={!p.canControl || !p.nowPlaying}
        onChange={(e) => p.seekPercent(parseFloat(e.target.value))}
        aria-label='Tiến trình bài hát'
      />
      <span className='h-time'>{formatTime(p.duration)}</span>
    </div>
  );
}

/** Mute button + volume slider (always usable, even for listeners). */
export function VolumeBar() {
  const p = usePlayerControls();
  const value = p.muted ? 0 : p.volume;
  return (
    <div className='h-volume'>
      <button
        type='button'
        className='h-ctl h-ctl--sm'
        onClick={p.toggleMute}
        aria-label={p.muted ? 'Bật tiếng' : 'Tắt tiếng'}
        aria-pressed={p.muted}
        title={p.muted ? 'Bật tiếng' : 'Tắt tiếng'}
      >
        {p.muted || p.volume === 0 ? (
          <VolumeX size={18} />
        ) : (
          <Volume2 size={18} />
        )}
      </button>
      <input
        type='range'
        className='h-range'
        min={0}
        max={100}
        value={value}
        style={vars({ '--p': `${value}%` })}
        onChange={(e) => p.setVolume(parseInt(e.target.value))}
        aria-label='Âm lượng'
      />
      <span className='h-time h-time--vol'>
        {String(value).padStart(3, '0')}
      </span>
    </div>
  );
}

/** Cute reminder for room listeners. */
export function ListenerHint({ className }: { className?: string }) {
  return (
    <p className={cx('h-hint', className)} role='note'>
      <Lock size={14} aria-hidden='true' />
      <span>Chỉ chủ phòng điều khiển được nhạc nha</span>
      <Heart size={14} fill='currentColor' aria-hidden='true' />
    </p>
  );
}
