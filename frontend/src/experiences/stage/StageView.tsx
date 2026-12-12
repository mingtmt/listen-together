import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  useAuth,
  usePlayerControls,
  useRoomExperience,
  useSpectrum,
} from '@/core/hooks';
import type { StageViewProps } from '../types';
import ExperienceStyles from '../shared/ExperienceStyles';
import { resolvePalette } from '../shared/color';
import { isLowPower, useDocumentVisible, useInView } from '../shared/hooks';
import {
  StageScene,
  stageBins,
  webglAvailable,
  type CameraMode,
} from './StageScene';
import { initials } from './textures';

/** CSS-only stage used when WebGL is unavailable (or crashed). */
function StageFallback({
  accent,
  title,
  artist,
  thumbnail,
  names,
}: {
  accent: string;
  title: string;
  artist: string;
  thumbnail: string;
  names: string[];
}) {
  return (
    <div
      className='absolute inset-0 flex flex-col items-center justify-end overflow-hidden pb-10'
      style={{
        background: `radial-gradient(ellipse at 50% 0%, ${accent}66, transparent 60%), linear-gradient(#05050c, #0b0b18)`,
      }}
    >
      <div className='flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center'>
        {thumbnail && (
          <img
            src={thumbnail}
            alt=''
            className='h-28 rounded-lg object-cover shadow-2xl sm:h-40'
            style={{ boxShadow: `0 0 60px ${accent}88` }}
          />
        )}
        <p className='text-lg font-bold text-white sm:text-2xl'>
          {title || 'Sân khấu'}
        </p>
        <p className='text-sm text-white/60'>
          {artist ||
            'Trình duyệt không hỗ trợ WebGL, đang dùng chế độ đơn giản.'}
        </p>
      </div>
      <div className='flex flex-wrap justify-center gap-2 px-4'>
        {names.slice(0, 10).map((n, i) => (
          <span
            key={`${n}-${i}`}
            className='grid size-10 place-items-center rounded-full border border-white/30 text-xs font-bold text-white'
            style={{
              background: `linear-gradient(135deg, ${accent}, #1f1f3a)`,
              animation: `xp-live ${1.2 + (i % 3) * 0.2}s ease-in-out infinite`,
            }}
            title={n}
          >
            {initials(n)}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * "Sân khấu": a WebGL concert stage (three.js) – LED wall with the current
 * track and a live spectrum, LED columns, truss with sweeping beams and lasers,
 * haze, a crowd of avatars that jump with the bass and a camera that orbits and
 * cuts on downbeats. Everything reacts to the real audio spectrum.
 */
export default function StageView({
  accent = '#6366f1',
  palette,
  className = '',
  members,
}: StageViewProps) {
  const { user } = useAuth();
  const { stage, setStage } = useRoomExperience();
  const { nowPlaying, currentIdx, queue } = usePlayerControls();
  const boxRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<StageScene | null>(null);
  const [failed, setFailed] = useState(() => !webglAvailable());
  const [camMode, setCamMode] = useState<CameraMode>('auto');
  const [panel, setPanel] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const visible = useDocumentVisible();
  const inView = useInView(boxRef);
  const pal = useMemo(() => resolvePalette(accent, palette), [accent, palette]);
  // Real spectrum (read inside the scene's own render loop, no React state per frame).
  const spectrum = useSpectrum({
    bins: stageBins(isLowPower()),
    smoothing: 0.5,
  });

  const trackId = nowPlaying?.id ?? '';
  const trackTitle = nowPlaying?.title ?? '';
  const trackArtist = nowPlaying?.artist ?? '';
  const trackThumb = nowPlaying?.thumbnail ?? '';
  const total = queue.length;
  const userName = user?.name ?? '';
  const memberKey = (members ?? []).map((m) => m.name).join('\u0000');

  // Keep the latest props reachable from the one-time scene creation.
  const initRef = useRef({ pal, stage, camMode });
  const spectrumRef = useRef(spectrum.getSpectrumFrame);
  useEffect(() => {
    initRef.current = { pal, stage, camMode };
    spectrumRef.current = spectrum.getSpectrumFrame;
  });

  /* Scene lifetime */
  useEffect(() => {
    const box = boxRef.current;
    if (!box || failed) return;
    let scene: StageScene;
    try {
      scene = new StageScene(box, initRef.current.pal, isLowPower());
    } catch (err) {
      console.warn('[StageView] WebGL init failed', err);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      return;
    }
    sceneRef.current = scene;
    scene.setIntensity(initRef.current.stage.fxIntensity);
    scene.setCameraMode(initRef.current.camMode);
    scene.setSpectrum(spectrumRef.current);
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [failed]);

  useEffect(() => {
    sceneRef.current?.setSpectrum(spectrum.getSpectrumFrame);
  }, [spectrum, failed]);
  useEffect(() => {
    sceneRef.current?.setPalette(pal);
  }, [pal, failed]);
  useEffect(() => {
    sceneRef.current?.setIntensity(stage.fxIntensity);
  }, [stage.fxIntensity, failed]);
  useEffect(() => {
    sceneRef.current?.setCameraMode(camMode);
  }, [camMode, failed]);
  useEffect(() => {
    sceneRef.current?.setUser(userName);
  }, [userName, failed]);
  useEffect(() => {
    sceneRef.current?.setMembers(memberKey ? memberKey.split('\u0000') : []);
  }, [memberKey, failed]);
  useEffect(() => {
    sceneRef.current?.setTrack(
      trackId
        ? {
            id: trackId,
            title: trackTitle,
            artist: trackArtist,
            thumbnail: trackThumb,
            index: currentIdx,
            total,
          }
        : null
    );
  }, [trackId, trackTitle, trackArtist, trackThumb, currentIdx, total, failed]);
  useEffect(() => {
    sceneRef.current?.setActive(visible && inView);
  }, [visible, inView, failed]);

  useEffect(() => {
    const onChange = () =>
      setFullscreen(document.fullscreenElement === boxRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    const el = boxRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  const pct = Math.round(stage.fxIntensity * 100);

  return (
    <div
      ref={boxRef}
      className={`relative isolate h-full min-h-[420px] w-full overflow-hidden rounded-xl bg-[#030308] text-white select-none ${className}`}
      style={{ ['--xp-accent' as string]: accent }}
    >
      <ExperienceStyles />
      {failed && (
        <StageFallback
          accent={accent}
          title={trackTitle}
          artist={trackArtist}
          thumbnail={trackThumb}
          names={[userName || 'Bạn', ...(members ?? []).map((m) => m.name)]}
        />
      )}

      <div className='pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2 sm:left-4 sm:top-4'>
        <span className='flex items-center gap-1.5 rounded-md bg-black/45 px-2 py-1 text-[11px] font-bold tracking-widest backdrop-blur-sm'>
          <Sparkles className='size-3.5' style={{ color: accent }} />
          SÂN KHẤU
        </span>
      </div>

      {/* Controls */}
      <div className='absolute right-3 top-3 z-20 flex flex-col items-end gap-2 sm:right-4 sm:top-4'>
        <div className='flex gap-1.5'>
          <button
            type='button'
            onClick={toggleFullscreen}
            aria-label={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className='grid size-9 place-items-center rounded-full border border-white/15 bg-black/50 text-white/85 backdrop-blur-md hover:bg-black/70'
          >
            {fullscreen ? (
              <Minimize2 className='size-4' />
            ) : (
              <Maximize2 className='size-4' />
            )}
          </button>
          <button
            type='button'
            onClick={() => setPanel((p) => !p)}
            aria-expanded={panel}
            aria-label='Điều khiển sân khấu'
            className='grid size-9 place-items-center rounded-full border border-white/15 bg-black/50 text-white/85 backdrop-blur-md hover:bg-black/70'
          >
            {panel ? (
              <X className='size-4' />
            ) : (
              <SlidersHorizontal className='size-4' />
            )}
          </button>
        </div>
        {panel && (
          <section
            aria-label='Điều khiển sân khấu'
            className='w-64 max-w-[calc(100vw-2rem)] space-y-3 rounded-2xl border border-white/15 bg-black/65 p-3.5 text-xs shadow-2xl backdrop-blur-xl'
            style={{ animation: 'xp-rise .2s ease-out' }}
          >
            <label className='block'>
              <span className='mb-1.5 flex items-center justify-between font-semibold'>
                <span>Cường độ hiệu ứng</span>
                <span className='tabular-nums text-white/70'>{pct}%</span>
              </span>
              <input
                type='range'
                min={0}
                max={1}
                step={0.01}
                value={stage.fxIntensity}
                onChange={(e) =>
                  setStage({ fxIntensity: Number(e.target.value) })
                }
                className='xp-range w-full'
                style={{
                  background: `linear-gradient(to right, ${accent} ${pct}%, rgba(255,255,255,.2) ${pct}%)`,
                }}
                aria-label='Cường độ hiệu ứng'
              />
            </label>
            <div>
              <span className='mb-1.5 flex items-center gap-1.5 font-semibold'>
                <Camera className='size-3.5' /> Camera
              </span>
              <div className='grid grid-cols-2 gap-1 rounded-xl bg-white/10 p-1'>
                {(
                  [
                    ['auto', 'Tự động'],
                    ['fixed', 'Cố định'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type='button'
                    onClick={() => setCamMode(id)}
                    aria-pressed={camMode === id}
                    className='rounded-lg py-1.5 font-medium transition-colors'
                    style={
                      camMode === id
                        ? { background: accent, color: '#fff' }
                        : { color: 'rgba(255,255,255,.7)' }
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              {camMode === 'fixed' && (
                <p className='mt-1.5 text-[11px] text-white/55'>
                  Kéo trên sân khấu để xoay góc nhìn.
                </p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
