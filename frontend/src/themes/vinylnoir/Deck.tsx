import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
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
import {
  formatTime,
  useBeat,
  useBreakpoint,
  usePlayerControls,
} from '@/core/hooks';
import Marquee from './Marquee';
import Spectrum from './Spectrum';
import Turntable from './Turntable';
import { TrackErratum } from './Notices';
import { Glyph } from './ui';
import { pad2, sideOf } from './utils';

type Controls = ReturnType<typeof usePlayerControls>;

const ICON = { size: 18, strokeWidth: 1.5 } as const;

/** Beat-synced on-air lamp (re-renders per beat, nothing else does). */
export function OnAir({ className = '' }: { className?: string }) {
  const { beat, playing } = useBeat();
  return (
    <span className={`vn-onair ${playing ? 'is-live' : ''} ${className}`}>
      <i key={playing ? beat : 'off'} className='vn-onair__dot' />
      <span>{playing ? 'On air' : 'Off air'}</span>
    </span>
  );
}

function Transport({ p, big = false }: { p: Controls; big?: boolean }) {
  const off = !p.canControl;
  const size = big ? 22 : ICON.size;
  return (
    <div className={`vn-transport ${big ? 'is-big' : ''}`}>
      <Glyph
        label='Trộn bài'
        active={p.isShuffle}
        disabled={off}
        onClick={p.toggleShuffle}
      >
        <Shuffle size={size} strokeWidth={1.5} />
      </Glyph>
      <Glyph label='Bài trước' disabled={off} onClick={p.prev}>
        <SkipBack size={size} strokeWidth={1.5} />
      </Glyph>
      <button
        type='button'
        className='vn-play'
        disabled={off}
        onClick={p.togglePlay}
        title={p.isPlaying ? 'Tạm dừng' : 'Phát'}
        aria-label={p.isPlaying ? 'Tạm dừng' : 'Phát'}
      >
        {p.isPlaying ? (
          <Pause size={big ? 26 : 20} strokeWidth={1.5} fill='currentColor' />
        ) : (
          <Play size={big ? 26 : 20} strokeWidth={1.5} fill='currentColor' />
        )}
      </button>
      <Glyph label='Bài sau' disabled={off} onClick={p.next}>
        <SkipForward size={size} strokeWidth={1.5} />
      </Glyph>
      <Glyph
        label={
          p.loopMode === 'one'
            ? 'Lặp một bài'
            : p.loopMode === 'all'
              ? 'Lặp cả hàng chờ'
              : 'Lặp lại'
        }
        active={p.loopMode !== 'none'}
        disabled={off}
        onClick={p.toggleLoop}
      >
        {p.loopMode === 'one' ? (
          <Repeat1 size={size} strokeWidth={1.5} />
        ) : (
          <Repeat size={size} strokeWidth={1.5} />
        )}
      </Glyph>
    </div>
  );
}

function Progress({ p }: { p: Controls }) {
  return (
    <div className='vn-prog'>
      <span className='vn-time'>{formatTime(p.currentTime)}</span>
      <input
        type='range'
        className='vn-range'
        min={0}
        max={100}
        step={0.1}
        value={p.progress}
        disabled={!p.canControl}
        style={{ '--p': `${p.progress}%` } as React.CSSProperties}
        onChange={(e) => p.seekPercent(parseFloat(e.target.value))}
        aria-label='Tiến trình'
        aria-valuetext={`${formatTime(p.currentTime)} trên ${formatTime(p.duration)}`}
      />
      <span className='vn-time'>{formatTime(p.duration)}</span>
    </div>
  );
}

function Volume({ p, className = '' }: { p: Controls; className?: string }) {
  const level = p.muted ? 0 : p.volume;
  return (
    <div className={`vn-vol ${className}`}>
      <Glyph
        label={p.muted || p.volume === 0 ? 'Bật tiếng' : 'Tắt tiếng'}
        onClick={p.toggleMute}
      >
        {p.muted || p.volume === 0 ? (
          <VolumeX {...ICON} />
        ) : (
          <Volume2 {...ICON} />
        )}
      </Glyph>
      <input
        type='range'
        className='vn-range'
        min={0}
        max={100}
        value={level}
        style={{ '--p': `${level}%` } as React.CSSProperties}
        onChange={(e) => p.setVolume(parseInt(e.target.value))}
        aria-label='Âm lượng'
      />
    </div>
  );
}

function HostNote() {
  return (
    <p className='vn-hostnote'>
      Chỉ chủ phòng được đặt kim xuống đĩa. Bạn là khách: cứ ngồi xuống và lắng
      nghe.
    </p>
  );
}

/** The failed-track notice as a one-line erratum, for the cramped decks. */
function DeckErratum({ message }: { message: string }) {
  return (
    <p role='alert' className='vn-deck__erratum'>
      <b>Đính chính</b>
      <span>{message}</span>
    </p>
  );
}

function sideLabel(p: Controls) {
  if (!p.nowPlaying) return 'Bàn xoay trống';
  return `Side ${sideOf(p.currentIdx, p.queue.length)} · Track ${pad2(p.currentIdx + 1)}/${pad2(p.queue.length)}`;
}

/** Phone / tablet / desktop turntable deck docked at the bottom. */
function WideDeck({ p }: { p: Controls }) {
  const np = p.nowPlaying;
  return (
    <section className='vn-deck' aria-label='Trình phát'>
      <Marquee paused={!p.isPlaying} className='vn-deck__ticker'>
        <b>{p.isPlaying ? 'Now spinning' : 'On the platter'}</b>
        <span>{np ? np.title : 'Chưa có đĩa'}</span>
        {np?.artist && <em>{np.artist}</em>}
        <span className='vn-star'>✦</span>
      </Marquee>
      <Spectrum variant='bars' bins={64} className='vn-deck__spec' />
      <div className='vn-deck__body'>
        <div className='vn-deck__rec'>
          <Turntable
            size='var(--vn-deck-rec)'
            thumb={np?.thumbnail}
            playing={p.isPlaying && !!np}
          />
        </div>
        <div className='vn-deck__info'>
          <p className='vn-kicker'>{sideLabel(p)}</p>
          <p className='vn-deck__title' title={np?.title}>
            {np ? np.title : 'Chưa có đĩa trên bàn xoay'}
          </p>
          {p.trackError ? (
            <DeckErratum message={p.trackError} />
          ) : (
            <p className='vn-deck__artist'>
              {np
                ? np.artist || 'Không rõ nghệ sĩ'
                : 'Chọn một bài trong Thư viện, hoặc nạp playlist vào phòng.'}
            </p>
          )}
        </div>
        <div className='vn-deck__ctl'>
          <Transport p={p} />
          <Volume p={p} className='vn-deck__vol' />
        </div>
        <div className='vn-deck__prog'>
          <Progress p={p} />
          {!p.canControl && <HostNote />}
        </div>
      </div>
    </section>
  );
}

/** Slim bar + full-screen "record sleeve" sheet for phones. */
function MobileDeck({ p }: { p: Controls }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const np = p.nowPlaying!;

  useEffect(() => {
    if (!open) return;
    const opener = openerRef.current;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus();
    };
  }, [open]);

  return (
    <>
      <section className='vn-mdeck' aria-label='Trình phát'>
        <span
          className='vn-mdeck__bar'
          style={{ width: `${p.progress}%` }}
          aria-hidden
        />
        <button
          ref={openerRef}
          type='button'
          className='vn-mdeck__open'
          onClick={() => setOpen(true)}
          aria-haspopup='dialog'
          aria-label={`Mở trình phát: ${np.title}`}
        >
          <Turntable
            size='44px'
            thumb={np.thumbnail}
            playing={p.isPlaying}
            arm={false}
          />
          <span className='vn-mdeck__text'>
            <span className='vn-mdeck__title'>{np.title}</span>
            {p.trackError ? (
              <span className='vn-mdeck__artist is-error'>
                Đính chính · {p.trackError}
              </span>
            ) : (
              <span className='vn-mdeck__artist'>
                {np.artist || sideLabel(p)}
              </span>
            )}
          </span>
        </button>
        <button
          type='button'
          className='vn-play is-small'
          disabled={!p.canControl}
          onClick={p.togglePlay}
          title={p.isPlaying ? 'Tạm dừng' : 'Phát'}
          aria-label={p.isPlaying ? 'Tạm dừng' : 'Phát'}
        >
          {p.isPlaying ? (
            <Pause size={18} strokeWidth={1.5} fill='currentColor' />
          ) : (
            <Play size={18} strokeWidth={1.5} fill='currentColor' />
          )}
        </button>
      </section>

      <div
        className={`vn-sheet ${open ? 'is-open' : ''}`}
        role='dialog'
        aria-modal='true'
        aria-label='Đang phát'
        aria-hidden={!open}
        inert={!open}
      >
        <div className='vn-sheet__top'>
          <button
            ref={closeRef}
            type='button'
            className='vn-glyph'
            onClick={() => setOpen(false)}
            aria-label='Thu nhỏ trình phát'
            title='Thu nhỏ'
          >
            <ChevronDown size={24} strokeWidth={1.5} />
          </button>
          <p className='vn-kicker'>{sideLabel(p)}</p>
          <OnAir />
        </div>
        <Marquee paused={!p.isPlaying} className='vn-sheet__ticker'>
          <b>{p.isPlaying ? 'Now spinning' : 'On the platter'}</b>
          <span>{np.title}</span>
          <span className='vn-star'>✦</span>
        </Marquee>
        <div className='vn-sheet__scroll'>
          <div className='vn-sheet__rec'>
            <Turntable
              size='min(64vw, 38vh)'
              thumb={np.thumbnail}
              playing={p.isPlaying}
            />
          </div>
          <Spectrum
            variant='curve'
            bins={48}
            scope
            className='vn-sheet__spec'
          />
          <h2 className='vn-sheet__title'>{np.title}</h2>
          <p className='vn-sheet__artist'>{np.artist || 'Không rõ nghệ sĩ'}</p>
          <TrackErratum />
          <Progress p={p} />
          <Transport p={p} big />
          {!p.canControl && <HostNote />}
          <Volume p={p} />
          {p.queue.length > 1 && (
            <div className='vn-sheet__queue'>
              <p className='vn-kicker'>Hàng chờ</p>
              <ol>
                {p.queue.map((q, i) => (
                  <li
                    key={`${q.id}-${i}`}
                    className={i === p.currentIdx ? 'is-current' : ''}
                  >
                    <span className='vn-qno'>{pad2(i + 1)}</span>
                    <button
                      type='button'
                      disabled={!p.canControl}
                      onClick={() => p.playIndex(i)}
                    >
                      {q.title}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/** Renders the right deck for the viewport, plus a spacer so content never hides behind it. */
export default function Deck() {
  const bp = useBreakpoint();
  const p = usePlayerControls();

  if (bp === 'mobile') {
    return p.nowPlaying ? (
      <>
        <div className='vn-spacer is-mobile' aria-hidden />
        <MobileDeck p={p} />
      </>
    ) : null;
  }
  return (
    <>
      <div className='vn-spacer' aria-hidden />
      <WideDeck p={p} />
    </>
  );
}
