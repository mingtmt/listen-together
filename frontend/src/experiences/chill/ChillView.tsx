import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  usePlayerControls,
  useRoomExperience,
  useSpectrum,
} from '@/core/hooks';
import { getBeatSnapshot, subscribeFrame } from '@/core/beat/beatClock';
import type { ExperienceProps } from '../types';
import ExperienceStyles from '../shared/ExperienceStyles';
import { parseColor } from '../shared/color';
import {
  isLowPower,
  useDocumentVisible,
  useInView,
  useReducedMotion,
} from '../shared/hooks';
import { hashString } from '../shared/seed';
import ChillPanel from './ChillPanel';
import { DEFAULT_WALLPAPER_ID, WALLPAPERS } from './catalogue';
import { SpectrumOverlay, RingViz } from './ChillViz';
import { SfxEngine } from './sfx';
import { useChillViz } from './vizStore';
import { WALLPAPER_FACTORIES } from './wallpapers';
import type { WallpaperAudio } from './draw';
import type { RGB } from '../shared/color';

const DATE_FMT = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return (
    <div className='text-right drop-shadow-[0_2px_8px_rgba(0,0,0,.6)]'>
      <div className='text-3xl font-light tabular-nums leading-none tracking-wide sm:text-5xl'>
        {hh}
        <span className={now.getSeconds() % 2 ? 'opacity-30' : 'opacity-100'}>
          :
        </span>
        {mm}
      </div>
      <div className='mt-1 text-[11px] capitalize text-white/70 sm:text-xs'>
        {DATE_FMT.format(now)}
      </div>
    </div>
  );
}

function NowPlayingCard({
  accent,
  ring,
  active,
  rgb,
}: {
  accent: string;
  /** Show the spectrum ring around the disc. */
  ring: boolean;
  active: boolean;
  rgb: RGB;
}) {
  const { nowPlaying, isPlaying, progress } = usePlayerControls();
  return (
    <div
      className={`pointer-events-auto flex w-full max-w-[min(20rem,calc(100%-8.5rem))] items-center rounded-2xl border border-white/15 bg-black/45 pr-4 text-white shadow-xl backdrop-blur-md transition-[padding,gap] sm:max-w-sm ${
        ring ? 'gap-5 py-[1.4rem] pl-[1.6rem]' : 'gap-3 p-2.5'
      }`}
      style={{ animation: 'xp-rise .4s ease-out' }}
    >
      <div className='relative size-12 shrink-0 sm:size-14'>
        {ring && <RingViz rgb={rgb} active={active} />}
        <div
          className='xp-spin relative size-full overflow-hidden rounded-full border border-white/20 bg-white/10'
          style={{
            animation: nowPlaying ? 'xp-spin 14s linear infinite' : undefined,
            animationPlayState: isPlaying ? 'running' : 'paused',
          }}
        >
          {nowPlaying && (
            <img
              src={nowPlaying.thumbnail}
              alt=''
              draggable={false}
              className='size-full object-cover'
            />
          )}
          <span className='absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/80 ring-2 ring-white/30' />
        </div>
      </div>
      <div className='min-w-0 flex-1'>
        <p className='text-[10px] font-semibold uppercase tracking-[.18em] text-white/55'>
          {isPlaying ? 'Đang phát' : nowPlaying ? 'Tạm dừng' : 'Góc chill'}
        </p>
        <p className='truncate text-sm font-semibold leading-tight'>
          {nowPlaying?.title ?? 'Chưa có bài hát nào'}
        </p>
        <p className='truncate text-xs text-white/60'>
          {nowPlaying
            ? nowPlaying.artist || 'Listen Together'
            : 'Thêm nhạc để bắt đầu phiên chill'}
        </p>
        <div className='mt-1.5 h-0.5 overflow-hidden rounded-full bg-white/15'>
          <div
            className='h-full rounded-full'
            style={{
              width: `${progress}%`,
              background: accent,
              transition: 'width .3s linear',
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default function ChillView({
  accent = '#38bdf8',
  palette,
  className = '',
}: ExperienceProps) {
  const { chill, setChill, setChillSfx } = useRoomExperience();
  const wallpaper = useMemo(
    () =>
      WALLPAPERS.find((w) => w.id === chill.wallpaperId) ??
      WALLPAPERS.find((w) => w.id === DEFAULT_WALLPAPER_ID)!,
    [chill.wallpaperId]
  );

  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flashRef = useRef({ at: -10, strength: 0 });
  const engineRef = useRef<SfxEngine | null>(null);
  const sfxRef = useRef(chill.sfx);
  const [panelOpen, setPanelOpen] = useState(false);
  const [tab, setTab] = useState<'wallpaper' | 'sound' | 'viz'>('wallpaper');
  const vizStyle = useChillViz((s) => s.style);
  const setVizStyle = useChillViz((s) => s.setStyle);
  const reactive = useChillViz((s) => s.reactive);
  const setReactive = useChillViz((s) => s.setReactive);
  const reactiveRef = useRef(reactive);
  // Wallpaper reactions read the real spectrum inside their own frame loop.
  const spectrum = useSpectrum({ bins: 16, smoothing: 0.5 });
  const [audioOn, setAudioOn] = useState(false);
  const [muted, setMuted] = useState(false);

  const visible = useDocumentVisible();
  const inView = useInView(boxRef);
  const reduced = useReducedMotion();
  const active = visible && inView;
  const accentRgb = useMemo(() => parseColor(accent, [56, 189, 248]), [accent]);
  const tint = palette?.[0] ?? accent;
  const vizRgb = useMemo(
    () => parseColor(palette?.[0] ?? accent, accentRgb),
    [palette, accent, accentRgb]
  );

  useEffect(() => {
    reactiveRef.current = reactive;
  }, [reactive]);

  /* ---------------- wallpaper render loop ---------------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    const factory = WALLPAPER_FACTORIES[wallpaper.id];
    if (!canvas || !box || !ctx || !factory) return;

    const low = isLowPower();
    const runtime = factory(hashString(wallpaper.id));
    const motion = reduced ? 0.4 : 1;
    // Smoothed audio mood handed to the wallpaper (reduced motion: halved).
    const audio: WallpaperAudio = {
      level: 0,
      bass: 0,
      mid: 0,
      treble: 0,
      bins: new Float32Array(16),
    };
    const amt = reduced ? 0.5 : 1;
    const follow = (cur: number, target: number) =>
      cur + (target - cur) * (target > cur ? 0.5 : 0.1);
    let W = 0;
    let H = 0;
    let t = 5;
    let last = performance.now();
    let lastDraw = 0;
    let unsub: (() => void) | null = null;
    let disposed = false;

    const render = (snap: ReturnType<typeof getBeatSnapshot>, now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)) * motion;
      last = now;
      t += dt;
      const react = reactiveRef.current && snap.playing;
      const energy = react ? snap.energy : 0;
      const fr = react ? spectrum.getSpectrumFrame() : null;
      audio.level = follow(audio.level, fr ? fr.level * amt : 0);
      audio.bass = follow(audio.bass, fr ? fr.bass * amt : 0);
      audio.mid = follow(audio.mid, fr ? fr.mid * amt : 0);
      audio.treble = follow(audio.treble, fr ? fr.treble * amt : 0);
      for (let i = 0; i < audio.bins.length; i++) {
        audio.bins[i] = follow(audio.bins[i], fr ? fr.bins[i] : 0);
      }
      runtime.draw(ctx, {
        t,
        dt,
        energy,
        beat: snap.beat,
        playing: snap.playing,
        motion,
        audio,
      });

      // Thunder flash (SFX) – gentle, skipped for reduced motion.
      const fl = flashRef.current;
      const age = now / 1000 - fl.at;
      if (!reduced && age >= 0 && age < 0.9) {
        const pulse = Math.max(0, Math.sin(age * 22)) * Math.exp(-age * 5);
        ctx.fillStyle = `rgba(200,215,255,${Math.min(0.28, pulse * 0.3 * fl.strength)})`;
        ctx.fillRect(0, 0, W, H);
      }
    };

    const fit = () => {
      const r = box.getBoundingClientRect();
      const cssW = Math.max(1, r.width);
      const cssH = Math.max(1, r.height);
      const maxPx = low ? 650_000 : 2_300_000;
      const scale = Math.min(
        window.devicePixelRatio || 1,
        low ? 1 : 1.5,
        Math.sqrt(maxPx / (cssW * cssH))
      );
      W = Math.max(2, Math.round(cssW * scale));
      H = Math.max(2, Math.round(cssH * scale));
      canvas.width = W;
      canvas.height = H;
      runtime.resize(W, H);
      if (!unsub && !disposed) render(getBeatSnapshot(), performance.now());
    };
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    fit();

    if (active) {
      last = performance.now();
      unsub = subscribeFrame((snap) => {
        const now = performance.now();
        if (low && now - lastDraw < 30) return;
        lastDraw = now;
        render(snap, now);
      });
    }

    return () => {
      disposed = true;
      unsub?.();
      ro.disconnect();
    };
  }, [wallpaper.id, active, reduced, spectrum]);

  /* ---------------- ambient sound engine ---------------- */
  useEffect(() => {
    const engine = new SfxEngine({
      onState: setAudioOn,
      onThunder: (strength) => {
        flashRef.current = { at: performance.now() / 1000, strength };
      },
    });
    engineRef.current = engine;
    engine.setVolumes(sfxRef.current);
    return () => {
      engineRef.current = null;
      void engine.dispose();
    };
  }, []);

  useEffect(() => {
    sfxRef.current = chill.sfx;
    engineRef.current?.setVolumes(chill.sfx);
  }, [chill.sfx]);

  const hasSfx = Object.values(chill.sfx).some((v) => v > 0);

  // Browsers only allow audio after a gesture: resume on the first interaction.
  useEffect(() => {
    if (!hasSfx || audioOn) return;
    const unlock = () => void engineRef.current?.unlock();
    const events = ['pointerdown', 'keydown', 'touchend'] as const;
    events.forEach((e) =>
      window.addEventListener(e, unlock, { once: true, passive: true })
    );
    return () => events.forEach((e) => window.removeEventListener(e, unlock));
  }, [hasSfx, audioOn]);

  const onSfx = useCallback(
    (id: string, volume: number) => {
      const engine = engineRef.current;
      void engine?.unlock().then(() => engine.setVolume(id, volume));
      engine?.setVolume(id, volume);
      setChillSfx(id, volume);
    },
    [setChillSfx]
  );

  const stopAll = useCallback(() => {
    for (const id of Object.keys(chill.sfx)) setChillSfx(id, 0);
  }, [chill.sfx, setChillSfx]);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      engineRef.current?.setMuted(!m);
      return !m;
    });
  }, []);

  return (
    <div
      ref={boxRef}
      className={`relative isolate h-full min-h-[420px] w-full overflow-hidden rounded-xl bg-black text-white select-none ${className}`}
      style={{ ['--xp-accent' as string]: accent }}
    >
      <ExperienceStyles />
      <canvas
        key={wallpaper.id}
        ref={canvasRef}
        aria-label={`Hình nền: ${wallpaper.name}`}
        role='img'
        className='absolute inset-0 size-full'
        style={{ animation: 'xp-fade-in .9s ease-out' }}
      />
      {/* Blend the wallpaper into the theme. */}
      <div
        aria-hidden
        className='pointer-events-none absolute inset-0'
        style={{ background: tint, mixBlendMode: 'soft-light', opacity: 0.22 }}
      />
      <div
        aria-hidden
        className='pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/35'
      />
      {(vizStyle === 'bars' || vizStyle === 'wave') && (
        <SpectrumOverlay style={vizStyle} rgb={vizRgb} active={active} />
      )}

      {/* Top bar */}
      <div className='pointer-events-none absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-3 sm:inset-x-5 sm:top-5'>
        <div className='flex flex-col items-start gap-2'>
          <span className='flex items-center gap-1.5 rounded-md bg-red-600/90 px-2 py-1 text-[11px] font-bold tracking-widest shadow-lg'>
            <span
              className='xp-live-dot size-1.5 rounded-full bg-white'
              style={{ animation: 'xp-live 1.6s ease-in-out infinite' }}
            />
            LIVE
          </span>
          <span className='rounded-md bg-black/35 px-2 py-1 text-[11px] text-white/80 backdrop-blur-sm'>
            {wallpaper.emoji} {wallpaper.name}
          </span>
        </div>
        <Clock />
      </div>

      {hasSfx && !audioOn && (
        <button
          type='button'
          onClick={() => void engineRef.current?.unlock()}
          className='absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full border border-white/20 bg-black/60 px-3 py-1.5 text-xs font-medium backdrop-blur-md hover:bg-black/75'
          style={{ animation: 'xp-rise .4s ease-out' }}
        >
          🔊 Chạm để bật âm thanh nền
        </button>
      )}

      <div className='pointer-events-none absolute bottom-3 left-3 z-10 flex w-full sm:bottom-5 sm:left-5'>
        <NowPlayingCard
          accent={accent}
          ring={vizStyle === 'ring'}
          active={active}
          rgb={vizRgb}
        />
      </div>

      <ChillPanel
        accent={accent}
        open={panelOpen}
        onToggle={() => setPanelOpen((o) => !o)}
        tab={tab}
        onTab={setTab}
        vizStyle={vizStyle}
        onVizStyle={setVizStyle}
        reactive={reactive}
        onReactive={setReactive}
        wallpaperId={wallpaper.id}
        onWallpaper={(id) => setChill({ wallpaperId: id })}
        sfx={chill.sfx}
        onSfx={onSfx}
        muted={muted}
        onToggleMute={toggleMute}
        onStopAll={stopAll}
        audioOn={audioOn}
      />
    </div>
  );
}
