import { Suspense, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
  useRoom,
} from '@/core/hooks';
import { BeatFxLayer, ChillView, StageView } from '@/experiences';
import type { RoomMode } from '@/types';
import { AudioUnlock } from './AudioUnlock';
import { BpmControl } from './BpmControl';
import { Dialogue, Loading, Say } from './Dialogue';
import { Sprite } from './Pixel';
import { Stage } from './Scene';
import { SoundForge } from './SoundForge';
import { Badge, Field, SongCard } from './ui';
import { btnGhostSm, btnIcon, btnSm } from './cls';

const ACCENT = '#7c4dff';
const PALETTE = ['#7c4dff', '#a98bff', '#f4f0ff', '#ff3b5c'];

const MODES: { id: RoomMode; en: string; label: string }[] = [
  { id: 'classic', en: 'CLASSIC', label: 'Cổ điển' },
  { id: 'stage', en: 'STAGE', label: 'Sân khấu' },
  { id: 'chill', en: 'CHILL', label: 'Thư giãn' },
];

/** Tiny hearts, one per party member currently in the room. */
function PartyHearts({ count }: { count: number | null }) {
  if (!count) return null;
  const shown = Math.min(count, 10);
  return (
    <div
      className='sq-party'
      role='img'
      aria-label={`${count} người trong phòng`}
    >
      <span className='sq-party__cap'>PARTY</span>
      {Array.from({ length: shown }, (_, i) => (
        <Sprite
          key={i}
          name='heartRed'
          px={3}
          className='sq-party__heart'
          style={{ animationDelay: `${i * 120}ms` }}
        />
      ))}
      {count > shown && (
        <span className='sq-party__more'>+{count - shown}</span>
      )}
    </div>
  );
}

export default function Room() {
  const { id } = useParams();
  const room = useRoom(id);
  const player = usePlayerControls();
  const { tracks } = useLibrary();
  const { playlists } = usePlaylists();
  const [loading, setLoading] = useState(false);
  const [showFx, setShowFx] = useState(false);
  const [showEq, setShowEq] = useState(false);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  const copy = (text: string, kind: 'code' | 'link') => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(kind);
      setTimeout(() => setCopied(null), 1800);
    });
  };

  return (
    <div className='sq-stack'>
      <AudioUnlock />

      {/* ---------- header ---------- */}
      <section className='sq-box sq-box--hi sq-panel sq-roomhead'>
        <div className='min-w-0'>
          <p className='sq-eyebrow'>
            <Sprite
              name='heart'
              px={2}
              className='sq-heart-color mr-2 inline-block'
            />
            PARTY · TỔ ĐỘI
          </p>
          <h1 className='sq-title'>{room.roomName || '...'}</h1>
          <div className='sq-badges'>
            {room.isOwner ? (
              <Badge tone='gold'>PARTY LEADER · Trưởng nhóm</Badge>
            ) : (
              <Badge>LISTENER · Người nghe</Badge>
            )}
            <Badge tone={room.isConnected ? 'green' : 'red'}>
              {room.isConnected ? '● Đã kết nối' : '○ Đang kết nối...'}
            </Badge>
            {room.memberCount !== null && (
              <Badge>{room.memberCount} người</Badge>
            )}
          </div>
        </div>
        <div className='sq-roomhead__code'>
          <span className='sq-label'>Mã phòng</span>
          <code className='sq-code sq-code--lg'>{room.roomId}</code>
          <div className='sq-roomhead__btns'>
            <button
              type='button'
              className={btnGhostSm}
              onClick={() => copy(room.roomId ?? '', 'code')}
            >
              {copied === 'code' ? 'Đã chép!' : 'Sao chép mã'}
            </button>
            <button
              type='button'
              className={btnSm}
              onClick={() => copy(window.location.href, 'link')}
            >
              {copied === 'link' ? 'Đã chép!' : 'Sao chép link mời'}
            </button>
          </div>
        </div>
      </section>

      {/* ---------- mode switch ---------- */}
      <div className='sq-modebar'>
        <div className='sq-seg' role='group' aria-label='Chế độ phòng'>
          {MODES.map((m) => (
            <button
              key={m.id}
              type='button'
              className='sq-seg__btn'
              aria-pressed={room.mode === m.id}
              onClick={() => room.setMode(m.id)}
            >
              <span className='sq-seg__en'>{m.en}</span>
              <span>{m.label}</span>
            </button>
          ))}
        </div>
        {room.mode === 'stage' && (
          <div className='sq-modebar__extra'>
            <label className='sq-check'>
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
        <button
          type='button'
          className={`${btnGhostSm} sq-forge-toggle`}
          aria-expanded={showEq}
          aria-controls='sq-room-forge'
          onClick={() => setShowEq((v) => !v)}
        >
          <Sprite name='gear' px={2} /> SOUND FORGE
        </button>
      </div>

      {showEq && (
        <div id='sq-room-forge'>
          <SoundForge headingTag='h2' />
        </div>
      )}

      {/* ---------- scene ---------- */}
      {room.mode === 'classic' ? (
        <Stage size='full' spectrum className='sq-room__stage'>
          <PartyHearts count={room.memberCount} />
        </Stage>
      ) : (
        <div className='sq-box sq-view'>
          <Suspense fallback={<Loading>Đang tải cảnh...</Loading>}>
            {room.mode === 'stage' ? (
              <StageView accent={ACCENT} palette={PALETTE} />
            ) : (
              <ChillView accent={ACCENT} />
            )}
            {showFx && room.mode === 'stage' && <BeatFxLayer accent={ACCENT} />}
          </Suspense>
        </div>
      )}

      {player.trackError && (
        <Dialogue tone='bad' alert text={player.trackError} />
      )}

      {!room.canControl && (
        <Dialogue text='Chỉ trưởng nhóm mới điều khiển được.' heart />
      )}

      {/* ---------- queue = card stack ---------- */}
      <section aria-label='Hàng chờ' className='sq-queue'>
        <div className='sq-row'>
          <h2 className='sq-h2'>
            Hàng chờ <span className='sq-count'>({player.queue.length})</span>
          </h2>
          {room.isOwner && player.queue.length > 0 && (
            <button
              type='button'
              className={btnGhostSm}
              onClick={player.clearQueue}
            >
              <Sprite name='trash' px={2} /> Xoá tất cả
            </button>
          )}
        </div>
        {player.queue.length === 0 ? (
          <Say tone='dim'>
            {room.isOwner
              ? 'Chưa có nhạc. Nạp playlist hoặc thêm bài từ thư viện bên dưới.'
              : 'Trưởng nhóm chưa thêm nhạc.'}
          </Say>
        ) : (
          <ol className='sq-cards sq-cards--list sq-queue__list'>
            {player.queue.map((q, i) => (
              <SongCard
                as='li'
                compact
                key={`${q.id}-${i}`}
                active={i === player.currentIdx}
                title={q.title}
                lv={String(i + 1).padStart(2, '0')}
                stats={
                  i === player.currentIdx
                    ? `♪ ĐANG PHÁT · ${q.artist}`
                    : q.artist || undefined
                }
                art={q.thumbnail}
                actions={
                  <>
                    <button
                      type='button'
                      className={btnSm}
                      disabled={!room.canControl}
                      onClick={() => player.playIndex(i)}
                    >
                      PLAY
                    </button>
                    {room.canControl && (
                      <button
                        type='button'
                        className={btnIcon}
                        onClick={() => player.removeIndex(i)}
                        title='Xoá'
                        aria-label={`Xoá ${q.title}`}
                      >
                        <Sprite name='cross' px={3} />
                      </button>
                    )}
                  </>
                }
              />
            ))}
          </ol>
        )}
      </section>

      {/* ---------- owner tools ---------- */}
      {room.isOwner && (
        <section className='sq-box sq-panel' aria-label='Công cụ trưởng nhóm'>
          <p className='sq-eyebrow'>PARTY LEADER</p>
          <h2 className='sq-h2'>Thêm nhạc</h2>
          <Field label='Nạp playlist (thay hàng chờ)'>
            <select
              className='sq-input sq-select'
              value=''
              disabled={loading}
              onChange={async (e) => {
                if (!e.target.value) return;
                setLoading(true);
                try {
                  await room.loadPlaylist(e.target.value);
                } finally {
                  setLoading(false);
                }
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
          </Field>
          <p className='sq-label mt-3'>Từ thư viện</p>
          <ul className='sq-picklist'>
            {tracks.length === 0 && (
              <li>
                <Say tone='dim'>Thư viện của bạn đang trống.</Say>
              </li>
            )}
            {tracks.map((t) => (
              <li key={t.id}>
                <span className='truncate'>{trackTitle(t)}</span>
                <button
                  type='button'
                  className={btnGhostSm}
                  onClick={() => room.addTrack(t)}
                >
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
