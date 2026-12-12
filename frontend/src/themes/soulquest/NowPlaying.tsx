import { Link } from 'react-router-dom';
import { formatTime, usePlayerControls } from '@/core/hooks';
import { Dialogue, Say } from './Dialogue';
import { Sprite } from './Pixel';
import { Spectrum } from './Spectrum';
import { HpBar, SongCard } from './ui';
import { btn, btnGhostSm, btnSm, btnWhite } from './cls';

/** Pixel transport button (icon sprite + accessible name). */
function Ctl({
  label,
  onClick,
  disabled,
  pressed,
  primary,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  primary?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type='button'
      className={`${primary ? btnSm : btnGhostSm} sq-btn--icon`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
    >
      {children}
    </button>
  );
}

/**
 * Now-playing as an RPG dialogue box pinned to the bottom of the screen:
 * typewriter song line, HP-bar style progress/volume, pixel transport.
 */
export function DialogueDock() {
  const p = usePlayerControls();
  const np = p.nowPlaying;
  const locked = !p.canControl;
  const listenerInRoom = p.isInRoom && !p.canControl;

  const line = np
    ? `Đang phát: ${np.title}`
    : listenerInRoom
      ? 'Trưởng nhóm chưa phát bài nào. Hãy chờ một chút...'
      : 'Chưa có bài nào. Hãy mở Thư viện và chọn một bản nhạc.';

  const loopLabel =
    p.loopMode === 'one'
      ? 'Lặp một bài'
      : p.loopMode === 'all'
        ? 'Lặp tất cả'
        : 'Không lặp';

  return (
    <section className='sq-dock' aria-label='Đang phát'>
      <Dialogue text={line} className='sq-dock__box'>
        {np && (
          <>
            <div className='sq-dock__meta'>
              <p className='sq-dock__artist'>
                {np.artist || '—'}
                {p.queue.length > 0 &&
                  ` · ${p.currentIdx + 1}/${p.queue.length}`}
              </p>
              <Spectrum
                bins={16}
                cell={3}
                barCells={2}
                className='sq-dock__spectrum'
              />
            </div>
            <div className='sq-dock__ctl'>
              <div className='sq-dock__btns'>
                <Ctl label='Bài trước' onClick={p.prev} disabled={locked}>
                  <Sprite name='prev' px={3} />
                </Ctl>
                <Ctl
                  label={p.isPlaying ? 'Tạm dừng' : 'Phát'}
                  onClick={p.togglePlay}
                  disabled={locked}
                  primary
                >
                  <Sprite name={p.isPlaying ? 'pause' : 'play'} px={3} />
                </Ctl>
                <Ctl label='Bài sau' onClick={p.next} disabled={locked}>
                  <Sprite name='next' px={3} />
                </Ctl>
                <button
                  type='button'
                  className={`${btnGhostSm} sq-toggle`}
                  onClick={p.toggleShuffle}
                  disabled={locked}
                  aria-pressed={p.isShuffle}
                  aria-label='Trộn bài'
                  title='Trộn bài'
                >
                  RND
                </button>
                <button
                  type='button'
                  className={`${btnGhostSm} sq-toggle`}
                  onClick={p.toggleLoop}
                  disabled={locked}
                  aria-pressed={p.loopMode !== 'none'}
                  aria-label={`Lặp lại: ${loopLabel}`}
                  title={`Lặp lại: ${loopLabel}`}
                >
                  LOOP{p.loopMode === 'one' ? ' 1' : ''}
                </button>
              </div>
              <HpBar
                className='sq-dock__time'
                caption='TIME'
                label='Tiến trình'
                value={p.progress}
                step={0.1}
                disabled={locked}
                onChange={p.seekPercent}
                left={
                  <span className='sq-time'>{formatTime(p.currentTime)}</span>
                }
                right={
                  <span className='sq-time'>{formatTime(p.duration)}</span>
                }
              />
              <div className='sq-dock__vol'>
                <button
                  type='button'
                  className={`${btnGhostSm} sq-btn--icon`}
                  onClick={p.toggleMute}
                  aria-label={p.muted ? 'Bật tiếng' : 'Tắt tiếng'}
                  aria-pressed={p.muted}
                  title={p.muted ? 'Bật tiếng' : 'Tắt tiếng'}
                >
                  <Sprite
                    name={p.muted || p.volume === 0 ? 'mute' : 'volume'}
                    px={3}
                  />
                </button>
                <HpBar
                  className='sq-dock__volbar'
                  caption='VOL'
                  tone='vol'
                  label='Âm lượng'
                  value={p.muted ? 0 : p.volume}
                  onChange={(v) => p.setVolume(Math.round(v))}
                />
              </div>
            </div>
          </>
        )}
        {p.trackError && (
          <Say tone='bad' alert className='sq-dock__lock'>
            {p.trackError}
          </Say>
        )}
        {listenerInRoom && (
          <Say tone='dim' className='sq-dock__lock'>
            Chỉ trưởng nhóm mới điều khiển được.
          </Say>
        )}
      </Dialogue>
    </section>
  );
}

/** Right column: current song as a character card with a stacked deck behind. */
export function NowCard() {
  const p = usePlayerControls();
  const np = p.nowPlaying;
  const locked = !p.canControl;

  if (!np) {
    return (
      <div className='sq-deck'>
        <SongCard
          title='Chưa có bài'
          lv='--'
          stats='Trống · chờ đồng đội'
          quote='Mỗi bài hát là một đồng đội mới. Hãy gọi họ ra nào.'
          actions={
            <Link to='/library' className={btn}>
              Mở thư viện
            </Link>
          }
        />
      </div>
    );
  }

  const stats = [np.artist, np.track?.mood].filter(Boolean).join(' · ');
  return (
    <div className='sq-deck'>
      <SongCard
        title={np.title}
        lv={p.currentIdx + 1}
        stats={stats || undefined}
        tags={np.track?.tags}
        quote={np.track?.note || 'Cùng nghe nhé. Âm nhạc hay hơn khi có bạn.'}
        art={np.thumbnail}
        favorite={np.track?.favorite}
        actions={
          <>
            <button
              type='button'
              className={btn}
              onClick={p.togglePlay}
              disabled={locked}
            >
              {p.isPlaying ? 'PAUSE' : 'PLAY'}
            </button>
            <button
              type='button'
              className={btnWhite}
              onClick={p.next}
              disabled={locked}
            >
              SKIP
            </button>
          </>
        }
      />
    </div>
  );
}

/** Next few songs of the active queue. */
export function NextUp() {
  const p = usePlayerControls();
  const upcoming = p.queue
    .map((q, i) => ({ q, i }))
    .slice(p.currentIdx + 1, p.currentIdx + 4);
  if (upcoming.length === 0) return null;
  return (
    <section className='sq-box sq-nextup' aria-label='Tiếp theo'>
      <p className='sq-eyebrow'>NEXT UP</p>
      <ol>
        {upcoming.map(({ q, i }) => (
          <li key={`${q.id}-${i}`}>
            <button
              type='button'
              disabled={!p.canControl}
              onClick={() => p.playIndex(i)}
              title={q.title}
            >
              <span className='sq-nextup__n'>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className='truncate'>{q.title}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
