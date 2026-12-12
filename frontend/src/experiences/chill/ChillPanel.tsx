import { useEffect, useSyncExternalStore } from 'react';
import { Check, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import { SFX, WALLPAPERS } from './catalogue';
import { VIZ_STYLES, type VizStyle } from './vizStore';
import {
  ensureThumbnails,
  getThumbnail,
  subscribeThumbnails,
  thumbnailVersion,
} from './thumbs';

interface Props {
  accent: string;
  open: boolean;
  onToggle: () => void;
  tab: 'wallpaper' | 'sound' | 'viz';
  onTab: (t: 'wallpaper' | 'sound' | 'viz') => void;
  vizStyle: VizStyle;
  onVizStyle: (s: VizStyle) => void;
  reactive: boolean;
  onReactive: (v: boolean) => void;
  wallpaperId: string;
  onWallpaper: (id: string) => void;
  sfx: Record<string, number>;
  onSfx: (id: string, volume: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  onStopAll: () => void;
  /** True while the AudioContext is running. */
  audioOn: boolean;
}

export default function ChillPanel({
  accent,
  open,
  onToggle,
  tab,
  onTab,
  vizStyle,
  onVizStyle,
  reactive,
  onReactive,
  wallpaperId,
  onWallpaper,
  sfx,
  onSfx,
  muted,
  onToggleMute,
  onStopAll,
  audioOn,
}: Props) {
  const activeSounds = SFX.filter((s) => (sfx[s.id] ?? 0) > 0).length;
  useSyncExternalStore(subscribeThumbnails, thumbnailVersion, () => 0);
  useEffect(() => {
    if (open) ensureThumbnails();
  }, [open]);

  return (
    <div
      className='pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col items-end gap-2 sm:left-auto sm:w-80'
      style={{
        ['--xp-accent' as string]: accent,
        maxHeight: 'calc(100% - 1.5rem)',
      }}
    >
      {open && (
        <section
          aria-label='Tùy chỉnh góc chill'
          className='pointer-events-auto flex min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-white/15 bg-black/60 text-white shadow-2xl backdrop-blur-xl'
          style={{ animation: 'xp-rise .22s ease-out' }}
        >
          <header className='flex items-center gap-1 border-b border-white/10 p-1.5'>
            {(
              [
                ['wallpaper', 'Hình nền'],
                [
                  'sound',
                  `Âm thanh${activeSounds ? ` · ${activeSounds}` : ''}`,
                ],
                ['viz', 'Phổ nhạc'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type='button'
                onClick={() => onTab(id)}
                aria-pressed={tab === id}
                className='flex-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors'
                style={
                  tab === id
                    ? { background: accent, color: '#fff' }
                    : { color: 'rgba(255,255,255,.7)' }
                }
              >
                {label}
              </button>
            ))}
            <button
              type='button'
              onClick={onToggle}
              aria-label='Đóng bảng tùy chỉnh'
              className='grid size-8 place-items-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white'
            >
              <X className='size-4' />
            </button>
          </header>

          <div className='min-h-0 flex-1 overflow-y-auto p-3'>
            {tab === 'wallpaper' ? (
              <ul className='grid grid-cols-2 gap-2'>
                {WALLPAPERS.map((w) => {
                  const thumb = getThumbnail(w.id);
                  const active = w.id === wallpaperId;
                  return (
                    <li key={w.id}>
                      <button
                        type='button'
                        onClick={() => onWallpaper(w.id)}
                        aria-pressed={active}
                        title={w.description}
                        className='group relative block aspect-video w-full overflow-hidden rounded-lg border-2 text-left transition-transform hover:scale-[1.03]'
                        style={{
                          borderColor: active ? accent : 'transparent',
                          background: `linear-gradient(135deg, ${w.colors[0]}, ${w.colors[1]} 55%, ${w.colors[2]})`,
                        }}
                      >
                        {thumb && (
                          <img
                            src={thumb}
                            alt=''
                            draggable={false}
                            className='absolute inset-0 size-full object-cover'
                          />
                        )}
                        <span className='absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1.5 pb-1 pt-4 text-[11px] font-medium leading-tight'>
                          {w.emoji} {w.name}
                        </span>
                        {active && (
                          <span
                            className='absolute right-1 top-1 grid size-5 place-items-center rounded-full text-white'
                            style={{ background: accent }}
                          >
                            <Check className='size-3' />
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : tab === 'viz' ? (
              <div className='flex flex-col gap-3'>
                <p className='text-[11px] text-white/60'>
                  Hình ảnh hóa phổ âm thanh thật của bài đang phát.
                </p>
                <ul className='grid grid-cols-2 gap-2'>
                  {VIZ_STYLES.map((v) => {
                    const active = v.id === vizStyle;
                    return (
                      <li key={v.id}>
                        <button
                          type='button'
                          onClick={() => onVizStyle(v.id)}
                          aria-pressed={active}
                          title={v.description}
                          className='flex h-full w-full flex-col items-start gap-1 rounded-xl border-2 bg-white/5 p-2.5 text-left transition-colors hover:bg-white/10'
                          style={{
                            borderColor: active
                              ? accent
                              : 'rgba(255,255,255,.08)',
                          }}
                        >
                          <span className='text-xl leading-none' aria-hidden>
                            {v.emoji}
                          </span>
                          <span className='text-xs font-semibold'>
                            {v.name}
                          </span>
                          <span className='text-[10px] leading-snug text-white/55'>
                            {v.description}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <label className='flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-white/5 px-3 py-2.5'>
                  <span>
                    <span className='block text-xs font-semibold'>
                      Hình nền phản ứng theo nhạc
                    </span>
                    <span className='block text-[10px] text-white/55'>
                      Mưa, cực quang, lửa, gió, neon... nhúc nhích nhẹ theo âm
                      thanh.
                    </span>
                  </span>
                  <input
                    type='checkbox'
                    checked={reactive}
                    onChange={(e) => onReactive(e.target.checked)}
                    className='size-4 shrink-0'
                    style={{ accentColor: accent }}
                  />
                </label>
              </div>
            ) : (
              <div className='flex flex-col gap-3'>
                <div className='flex items-center justify-between gap-2 text-[11px] text-white/60'>
                  <span>
                    {audioOn || activeSounds === 0
                      ? 'Trộn âm thanh môi trường theo ý bạn.'
                      : 'Chạm vào bất kỳ đâu để bật âm thanh.'}
                  </span>
                  <span className='flex shrink-0 gap-1'>
                    <button
                      type='button'
                      onClick={onToggleMute}
                      aria-label={
                        muted ? 'Bật âm thanh nền' : 'Tắt tiếng âm thanh nền'
                      }
                      className='grid size-7 place-items-center rounded-lg bg-white/10 hover:bg-white/20'
                    >
                      {muted ? (
                        <VolumeX className='size-3.5' />
                      ) : (
                        <Volume2 className='size-3.5' />
                      )}
                    </button>
                    <button
                      type='button'
                      onClick={onStopAll}
                      disabled={activeSounds === 0}
                      className='rounded-lg bg-white/10 px-2 text-[11px] font-medium hover:bg-white/20 disabled:opacity-40'
                    >
                      Tắt hết
                    </button>
                  </span>
                </div>
                {SFX.map((s) => {
                  const v = sfx[s.id] ?? 0;
                  return (
                    <label
                      key={s.id}
                      className='flex items-center gap-2.5'
                      title={s.description}
                    >
                      <span
                        className='w-5 shrink-0 text-center text-base'
                        aria-hidden
                      >
                        {s.emoji}
                      </span>
                      <span className='w-24 shrink-0 text-xs font-medium'>
                        {s.name}
                      </span>
                      <input
                        type='range'
                        min={0}
                        max={1}
                        step={0.01}
                        value={v}
                        aria-label={`Âm lượng ${s.name}`}
                        onChange={(e) => onSfx(s.id, Number(e.target.value))}
                        className='xp-range min-w-0 flex-1'
                        style={{
                          background: `linear-gradient(to right, ${accent} ${v * 100}%, rgba(255,255,255,.2) ${v * 100}%)`,
                        }}
                      />
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
      <button
        type='button'
        onClick={onToggle}
        aria-expanded={open}
        aria-label='Tùy chỉnh góc chill'
        className='pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-colors hover:bg-black/70'
      >
        <SlidersHorizontal className='size-4' style={{ color: accent }} />
        Tùy chỉnh
        {activeSounds > 0 && (
          <span
            className='grid min-w-5 place-items-center rounded-full px-1 text-[10px]'
            style={{ background: accent }}
          >
            {activeSounds}
          </span>
        )}
      </button>
    </div>
  );
}
