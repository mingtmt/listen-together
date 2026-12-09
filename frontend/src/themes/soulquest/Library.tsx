import { useState } from 'react';
import {
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
} from '@/core/hooks';
import { errorMessage } from '@/services/errors';
import type { LibraryTrack, TrackPreview } from '@/types';
import { Dialogue, Loading, Say } from './Dialogue';
import { Sprite } from './Pixel';
import TrackMetaForm from './TrackMetaForm';
import { Field, Heading, SongCard } from './ui';
import { btn, btnGhostSm, btnIcon, btnSm, input } from './cls';

function AddTrack() {
  const lib = useLibrary();
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<TrackPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPreview = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPreview(null);
    try {
      setPreview(await lib.previewUrl(url));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className='sq-box sq-box--hi sq-panel' aria-label='Thêm bài hát'>
      <Dialogue
        className='sq-panel__say'
        text='Dán link YouTube để triệu hồi một đồng đội mới.'
        heart={false}
      />
      <form onSubmit={fetchPreview} className='sq-inline'>
        <Field label='Link YouTube' className='sq-grow'>
          <input
            className={input}
            inputMode='url'
            placeholder='https://www.youtube.com/watch?v=...'
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </Field>
        <button className={`${btn} sq-inline__go`} disabled={loading || !url.trim()}>
          {loading ? 'Đang tải...' : 'Xem trước'}
        </button>
      </form>
      {error && (
        <Say tone='bad' alert className='mt-3'>
          {error}
        </Say>
      )}
      {preview && (
        <div className='sq-preview'>
          <div className='sq-preview__head'>
            <img src={preview.thumbnail} alt='' className='sq-preview__img' />
            <div className='min-w-0'>
              <p className='sq-preview__title'>{preview.title}</p>
              <p className='sq-stats'>{preview.author}</p>
            </div>
          </div>
          {preview.duplicate ? (
            <Say tone='bad'>Bài này đã có trong thư viện.</Say>
          ) : (
            <TrackMetaForm
              submitLabel='Lưu vào thư viện'
              onSubmit={async (metadata) => {
                try {
                  await lib.saveTrack(preview, metadata);
                  setPreview(null);
                  setUrl('');
                } catch (err) {
                  setError(errorMessage(err));
                }
              }}
            />
          )}
        </div>
      )}
    </section>
  );
}

function TrackCard({
  track,
  index,
  compact,
}: {
  track: LibraryTrack;
  index: number;
  compact: boolean;
}) {
  const lib = useLibrary();
  const player = usePlayerControls();
  const { playlists, addTrack } = usePlaylists();
  const [editing, setEditing] = useState(false);

  const stats = [track.artist || track.author, track.mood]
    .filter(Boolean)
    .join(' · ');

  return (
    <SongCard
      as='li'
      compact={compact}
      title={trackTitle(track)}
      lv={String(index + 1).padStart(2, '0')}
      stats={stats}
      tags={track.tags}
      quote={editing ? undefined : track.note}
      art={track.thumbnail}
      favorite={track.favorite}
      actions={
        <>
          <button
            type='button'
            className={btnSm}
            title='Phát ngay'
            disabled={!player.canControl}
            onClick={() => player.playTracks([track])}
          >
            PLAY
          </button>
          <button
            type='button'
            className={btnGhostSm}
            title='Thêm vào hàng chờ'
            disabled={!player.canControl}
            onClick={() => player.addTracks([track])}
          >
            +QUEUE
          </button>
          <button
            type='button'
            className={btnIcon}
            title='Yêu thích'
            aria-label='Yêu thích'
            aria-pressed={track.favorite}
            onClick={() => lib.toggleFavorite(track.id)}
          >
            <Sprite name={track.favorite ? 'heartRed' : 'heart'} px={3} />
          </button>
          <button
            type='button'
            className={btnIcon}
            title='Sửa'
            aria-label='Sửa'
            aria-pressed={editing}
            onClick={() => setEditing(!editing)}
          >
            <Sprite name='pencil' px={3} />
          </button>
          <button
            type='button'
            className={btnIcon}
            title='Xoá'
            aria-label='Xoá'
            onClick={() => {
              if (confirm('Xoá bài này khỏi thư viện?'))
                lib.removeTrack(track.id);
            }}
          >
            <Sprite name='trash' px={3} />
          </button>
          {playlists.length > 0 && (
            <select
              className='sq-input sq-select sq-select--sm'
              aria-label='Thêm vào playlist'
              value=''
              onChange={(e) =>
                e.target.value && addTrack(e.target.value, track.id)
              }
            >
              <option value=''>+ Playlist</option>
              {playlists.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </>
      }
    >
      {editing && (
        <div className='sq-songcard__edit'>
          <TrackMetaForm
            initial={track}
            submitLabel='Lưu'
            onCancel={() => setEditing(false)}
            onSubmit={async (metadata) => {
              await lib.updateTrack(track.id, metadata);
              setEditing(false);
            }}
          />
        </div>
      )}
    </SongCard>
  );
}

export default function Library() {
  const [text, setText] = useState('');
  const [tag, setTag] = useState('');
  const [mood, setMood] = useState('');
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const { tracks, filtered, allTags, allMoods, isLoading } = useLibrary({
    text,
    tag: tag || undefined,
    mood: mood || undefined,
    favoriteOnly,
  });

  return (
    <div className='sq-stack'>
      <Heading tag='INVENTORY · TÚI ĐỒ' title='Thư viện' icon='chest'>
        <span className='sq-count'>
          {filtered.length}/{tracks.length} bài
        </span>
      </Heading>

      <AddTrack />

      <section className='sq-box sq-panel' aria-label='Bộ lọc'>
        <div className='sq-filters'>
          <Field label='Tìm kiếm' className='sq-grow'>
            <input
              className={input}
              type='search'
              placeholder='Bài hát, nghệ sĩ, tag...'
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          <Field label='Tag'>
            <select
              className='sq-input sq-select'
              value={tag}
              onChange={(e) => setTag(e.target.value)}
            >
              <option value=''>Tất cả tag</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          </Field>
          <Field label='Tâm trạng'>
            <select
              className='sq-input sq-select'
              value={mood}
              onChange={(e) => setMood(e.target.value)}
            >
              <option value=''>Tất cả</option>
              {allMoods.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
          <label className='sq-check'>
            <input
              type='checkbox'
              checked={favoriteOnly}
              onChange={(e) => setFavoriteOnly(e.target.checked)}
            />
            <span>Chỉ yêu thích</span>
          </label>
          <div className='sq-seg' role='group' aria-label='Kiểu hiển thị'>
            {(['grid', 'list'] as const).map((v) => (
              <button
                key={v}
                type='button'
                className='sq-seg__btn'
                aria-pressed={view === v}
                onClick={() => setView(v)}
              >
                {v === 'grid' ? 'THẺ' : 'DANH SÁCH'}
              </button>
            ))}
          </div>
        </div>
      </section>

      {isLoading ? (
        <Loading>Đang lục túi đồ...</Loading>
      ) : filtered.length === 0 ? (
        <Say tone='dim'>
          {tracks.length === 0
            ? 'Thư viện trống. Hãy dán link YouTube để thêm bài đầu tiên.'
            : 'Không có bài nào khớp bộ lọc.'}
        </Say>
      ) : (
        <ul className={`sq-cards ${view === 'list' ? 'sq-cards--list' : ''}`}>
          {filtered.map((t, i) => (
            <TrackCard key={t.id} track={t} index={i} compact={view === 'list'} />
          ))}
        </ul>
      )}
    </div>
  );
}
