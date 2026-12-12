import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Link2,
  Plus,
  SlidersVertical,
  Trash2,
  X,
} from 'lucide-react';
import {
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
  useRoom,
} from '@/core/hooks';
import { BeatFxLayer, ChillView, StageView } from '@/experiences';
import type { RoomMode } from '@/types';
import BpmControl from './BpmControl';
import ConsoleDrawer from './ConsoleDrawer';
import { NeedleNotice, TrackErratum } from './Notices';
import Spectrum from './Spectrum';
import Turntable from './Turntable';
import { Glyph, Note, Sleeve } from './ui';
import { ACCENT, PALETTE, pad2, sideOf } from './utils';

const MODES: { id: RoomMode; no: string; label: string; en: string }[] = [
  { id: 'classic', no: 'I', label: 'Cổ điển', en: 'Classic' },
  { id: 'stage', no: 'II', label: 'Sân khấu', en: 'Stage' },
  { id: 'chill', no: 'III', label: 'Thư giãn', en: 'Chill' },
];

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };
  return { copied, copy };
}

export default function Room() {
  const { id } = useParams();
  const room = useRoom(id);
  const player = usePlayerControls();
  const { tracks } = useLibrary();
  const { playlists } = usePlaylists();
  const [loading, setLoading] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const consoleBtn = useRef<HTMLButtonElement>(null);
  const closeConsole = useCallback(() => setConsoleOpen(false), []);
  const [showFx, setShowFx] = useState(false);
  const { copied, copy } = useCopy();
  const np = player.nowPlaying;

  return (
    <div className='vn-spread vn-room'>
      <header className='vn-roomhead'>
        <p className='vn-pagehead__meta'>
          <span className='vn-no'>Session</span>
          <span className='vn-rule' aria-hidden />
          <span>Mã #{room.roomId}</span>
        </p>
        <h1 className='vn-h1 vn-roomhead__name'>{room.roomName || '...'}</h1>
        <div className='vn-roomhead__facts'>
          <span className={`vn-role ${room.isOwner ? 'is-host' : ''}`}>
            <b>{room.isOwner ? 'Host' : 'Guest'}</b>
            <span>{room.isOwner ? 'Chủ phòng' : 'Người nghe'}</span>
          </span>
          <span
            className={`vn-conn ${room.isConnected ? 'is-live' : ''}`}
            role='status'
          >
            <i aria-hidden />
            {room.isConnected ? 'Đã kết nối' : 'Đang kết nối...'}
          </span>
          {room.memberCount !== null && (
            <span className='vn-conn__count'>
              {pad2(room.memberCount)} người trong phòng
            </span>
          )}
          <span className='vn-roomhead__btns'>
            <button
              type='button'
              className='vn-btn vn-btn--ghost vn-btn--sm'
              onClick={() => copy('code', room.roomId)}
            >
              {copied === 'code' ? (
                <Check size={14} strokeWidth={1.5} />
              ) : (
                <Copy size={14} strokeWidth={1.5} />
              )}
              {copied === 'code' ? 'Đã chép mã' : 'Sao chép mã'}
            </button>
            <button
              type='button'
              className='vn-btn vn-btn--sm'
              onClick={() => copy('link', window.location.href)}
            >
              {copied === 'link' ? (
                <Check size={14} strokeWidth={1.5} />
              ) : (
                <Link2 size={14} strokeWidth={1.5} />
              )}
              {copied === 'link' ? 'Đã chép link' : 'Sao chép link mời'}
            </button>
            <button
              ref={consoleBtn}
              type='button'
              className='vn-btn vn-btn--ghost vn-btn--sm vn-btn--console'
              aria-haspopup='dialog'
              aria-expanded={consoleOpen}
              onClick={() => setConsoleOpen(true)}
            >
              <SlidersVertical size={14} strokeWidth={1.5} />
              Console · EQ
            </button>
          </span>
        </div>
      </header>

      <NeedleNotice variant='inline' />
      <TrackErratum className='vn-room__errata' />

      <div className='vn-modebar'>
        <div className='vn-modes' role='group' aria-label='Chế độ phòng'>
          {MODES.map((m) => (
            <button
              key={m.id}
              type='button'
              className={`vn-mode ${room.mode === m.id ? 'is-on' : ''}`}
              aria-pressed={room.mode === m.id}
              onClick={() => room.setMode(m.id)}
            >
              <span className='vn-mode__no'>{m.no}</span>
              <span className='vn-mode__label'>{m.label}</span>
              <span className='vn-mode__en'>{m.en}</span>
            </button>
          ))}
        </div>
        {room.mode === 'stage' && (
          <div className='vn-stagectl'>
            <label className='vn-check'>
              <input
                type='checkbox'
                checked={showFx}
                onChange={(e) => setShowFx(e.target.checked)}
              />
              <span>Hiệu ứng beat</span>
            </label>
            <BpmControl />
          </div>
        )}
      </div>

      {room.mode !== 'classic' && (
        <div className='vn-frame'>
          <div className='vn-frame__cap'>
            <span className='vn-kicker'>
              {room.mode === 'stage'
                ? 'Sân khấu · Live stage'
                : 'Thư giãn · Late lounge'}
            </span>
            <Spectrum variant='bars' bins={28} className='vn-frame__spec' />
          </div>
          <div className='vn-frame__stage'>
            <Suspense fallback={<Note>Đang tải...</Note>}>
              {room.mode === 'stage' ? (
                <StageView accent={ACCENT} palette={PALETTE} />
              ) : (
                <ChillView accent={ACCENT} />
              )}
              {showFx && room.mode === 'stage' && (
                <BeatFxLayer accent={ACCENT} />
              )}
            </Suspense>
          </div>
        </div>
      )}

      <div
        className={`vn-roomgrid ${room.mode === 'classic' ? 'is-classic' : ''}`}
      >
        {room.mode === 'classic' && (
          <section className='vn-roomdeck' aria-label='Bàn xoay'>
            <div className='vn-roomdeck__rec'>
              <Spectrum
                variant='ring'
                bins={36}
                inner={0.72}
                className='vn-roomdeck__ring'
              />
              <Turntable
                size='var(--rt)'
                thumb={np?.thumbnail}
                playing={player.isPlaying && !!np}
              />
            </div>
            <div className='vn-roomdeck__text'>
              <p className='vn-kicker'>
                {np
                  ? `Side ${sideOf(player.currentIdx, player.queue.length)} · Track ${pad2(player.currentIdx + 1)}`
                  : 'Bàn xoay trống'}
              </p>
              <p className='vn-roomdeck__title'>
                {np ? np.title : 'Chưa có đĩa trên bàn xoay'}
              </p>
              <p className='vn-roomdeck__artist'>
                {np
                  ? np.artist || 'Không rõ nghệ sĩ'
                  : room.isOwner
                    ? 'Nạp playlist hoặc thêm bài từ thư viện bên dưới.'
                    : 'Chủ phòng chưa thêm nhạc.'}
              </p>
              {!room.canControl && (
                <p className='vn-hostnote'>
                  Chỉ chủ phòng được đặt kim xuống đĩa. Bạn là khách: cứ ngồi
                  xuống và lắng nghe.
                </p>
              )}
              <Spectrum
                variant='curve'
                bins={56}
                scope
                className='vn-roomdeck__scope'
              />
            </div>
          </section>
        )}

        <section className='vn-queue' aria-labelledby='vn-queue-h'>
          <div className='vn-queue__head'>
            <h2 id='vn-queue-h' className='vn-side'>
              <span>Hàng chờ · {pad2(player.queue.length)}</span>
              <i aria-hidden />
            </h2>
            {room.isOwner && player.queue.length > 0 && (
              <button className='vn-link' onClick={player.clearQueue}>
                <Trash2 size={13} strokeWidth={1.5} aria-hidden /> Xoá tất cả
              </button>
            )}
          </div>
          {player.queue.length === 0 ? (
            <Note>
              {room.isOwner
                ? 'Chưa có nhạc. Nạp playlist hoặc thêm bài từ thư viện bên dưới.'
                : 'Chủ phòng chưa thêm nhạc.'}
            </Note>
          ) : (
            <ol className='vn-index vn-index--queue'>
              {player.queue.map((q, i) => (
                <li
                  key={`${q.id}-${i}`}
                  className={`vn-row vn-row--queue ${i === player.currentIdx ? 'is-current' : ''}`}
                >
                  <div className='vn-row__main'>
                    <span className='vn-row__no' aria-hidden>
                      {pad2(i + 1)}
                    </span>
                    <Sleeve src={q.thumbnail} className='vn-row__sleeve' />
                    <button
                      className='vn-row__play'
                      disabled={!room.canControl}
                      onClick={() => player.playIndex(i)}
                      aria-current={
                        i === player.currentIdx ? 'true' : undefined
                      }
                    >
                      <span className='vn-row__title'>{q.title}</span>
                      {q.artist && (
                        <span className='vn-row__meta'>{q.artist}</span>
                      )}
                    </button>
                    {room.canControl && (
                      <Glyph
                        label='Xoá khỏi hàng chờ'
                        onClick={() => player.removeIndex(i)}
                      >
                        <X size={16} strokeWidth={1.5} />
                      </Glyph>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {room.isOwner && (
        <section className='vn-booth vn-paper' aria-labelledby='vn-booth-h'>
          <p className='vn-kicker'>Buồng DJ · Host booth</p>
          <h2 id='vn-booth-h' className='vn-h3'>
            Thêm nhạc <em>cho phòng</em>
          </h2>
          <label className='vn-field'>
            <span className='vn-label'>Nạp playlist (thay hàng chờ)</span>
            <select
              className='vn-select'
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
                {loading ? 'Đang nạp...' : 'Chọn một playlist...'}
              </option>
              {playlists.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.trackIds.length})
                </option>
              ))}
            </select>
          </label>
          <p className='vn-label'>Hoặc thêm từng bài từ thư viện</p>
          <ul className='vn-crate__list vn-crate__list--paper'>
            {tracks.length === 0 && (
              <li className='vn-note'>Thư viện của bạn đang trống.</li>
            )}
            {tracks.map((t) => (
              <li key={t.id}>
                <Sleeve src={t.thumbnail} className='vn-crate__sleeve' />
                <span className='vn-crate__title'>{trackTitle(t)}</span>
                <Glyph
                  label={`Thêm ${trackTitle(t)}`}
                  onClick={() => room.addTrack(t)}
                >
                  <Plus size={16} strokeWidth={1.5} />
                </Glyph>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ConsoleDrawer
        open={consoleOpen}
        onClose={closeConsole}
        openerRef={consoleBtn}
      />
    </div>
  );
}
