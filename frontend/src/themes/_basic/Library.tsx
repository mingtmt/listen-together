import { useState } from 'react';
import { Heart, ListPlus, Pencil, Play, Trash2 } from 'lucide-react';
import {
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
} from '@/core/hooks';
import { errorMessage } from '@/services/errors';
import type { LibraryTrack, TrackPreview } from '@/types';
import TrackMetaForm from './TrackMetaForm';
import { btn, btnGhost, card, errorBox, input, pageTitle } from './styles';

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
    <section className={`${card} mb-6`}>
      <form onSubmit={fetchPreview} className='flex gap-2'>
        <input
          className={input}
          placeholder='Dán link YouTube...'
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button className={btn} disabled={loading || !url.trim()}>
          {loading ? 'Đang tải...' : 'Xem trước'}
        </button>
      </form>
      {error && <p className={`${errorBox} mt-3`}>{error}</p>}
      {preview && (
        <div className='mt-4 flex flex-col gap-3'>
          <div className='flex items-center gap-3'>
            <img
              src={preview.thumbnail}
              alt=''
              className='h-16 w-28 rounded object-cover'
            />
            <div className='min-w-0'>
              <p className='truncate font-medium'>{preview.title}</p>
              <p className='truncate text-sm text-slate-500'>
                {preview.author}
              </p>
            </div>
          </div>
          {preview.duplicate ? (
            <p className={errorBox}>Bài này đã có trong thư viện.</p>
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

function TrackRow({ track }: { track: LibraryTrack }) {
  const lib = useLibrary();
  const player = usePlayerControls();
  const { playlists, addTrack } = usePlaylists();
  const [editing, setEditing] = useState(false);

  return (
    <li className={card}>
      <div className='flex flex-wrap items-center gap-3'>
        <img
          src={track.thumbnail}
          alt=''
          className='h-12 w-20 shrink-0 rounded object-cover'
        />
        <div className='min-w-0 flex-1 basis-40'>
          <p className='truncate font-medium'>{trackTitle(track)}</p>
          <p className='truncate text-sm text-slate-500'>
            {track.artist || track.author}
            {track.mood && ` · ${track.mood}`}
          </p>
          {track.tags.length > 0 && (
            <p className='truncate text-xs text-indigo-600'>
              {track.tags.map((t) => `#${t}`).join(' ')}
            </p>
          )}
        </div>
        <div className='flex flex-wrap items-center gap-1'>
          <button
            className={btnGhost}
            title='Phát ngay'
            disabled={!player.canControl}
            onClick={() => player.playTracks([track])}
          >
            <Play size={14} />
          </button>
          <button
            className={btnGhost}
            title='Thêm vào hàng chờ'
            disabled={!player.canControl}
            onClick={() => player.addTracks([track])}
          >
            <ListPlus size={14} />
          </button>
          <button
            className={`${btnGhost} ${track.favorite ? 'text-rose-600' : ''}`}
            title='Yêu thích'
            onClick={() => lib.toggleFavorite(track.id)}
          >
            <Heart size={14} fill={track.favorite ? 'currentColor' : 'none'} />
          </button>
          <button
            className={btnGhost}
            title='Sửa'
            onClick={() => setEditing(!editing)}
          >
            <Pencil size={14} />
          </button>
          <button
            className={btnGhost}
            title='Xoá'
            onClick={() => {
              if (confirm('Xoá bài này khỏi thư viện?'))
                lib.removeTrack(track.id);
            }}
          >
            <Trash2 size={14} />
          </button>
          {playlists.length > 0 && (
            <select
              className='rounded-md border border-slate-300 px-2 py-1.5 text-sm'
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
        </div>
      </div>
      {track.note && !editing && (
        <p className='mt-2 text-sm text-slate-500'>{track.note}</p>
      )}
      {editing && (
        <div className='mt-3'>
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
    </li>
  );
}

export default function Library() {
  const [text, setText] = useState('');
  const [tag, setTag] = useState('');
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const { tracks, filtered, allTags, isLoading } = useLibrary({
    text,
    tag: tag || undefined,
    favoriteOnly,
  });

  return (
    <div>
      <h1 className={pageTitle}>Thư viện</h1>
      <AddTrack />

      <div className='mb-4 flex flex-wrap items-center gap-2'>
        <input
          className={`${input} max-w-xs`}
          placeholder='Tìm bài hát, nghệ sĩ, tag...'
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select
          className='rounded-md border border-slate-300 px-2 py-2 text-sm'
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
        <label className='flex items-center gap-2 text-sm'>
          <input
            type='checkbox'
            checked={favoriteOnly}
            onChange={(e) => setFavoriteOnly(e.target.checked)}
          />
          Chỉ yêu thích
        </label>
        <span className='ml-auto text-sm text-slate-500'>
          {filtered.length}/{tracks.length} bài
        </span>
      </div>

      {isLoading ? (
        <p className='text-slate-500'>Đang tải...</p>
      ) : filtered.length === 0 ? (
        <p className='text-slate-500'>
          {tracks.length === 0
            ? 'Thư viện trống. Hãy dán link YouTube để thêm bài đầu tiên.'
            : 'Không có bài nào khớp bộ lọc.'}
        </p>
      ) : (
        <ul className='flex flex-col gap-3'>
          {filtered.map((t) => (
            <TrackRow key={t.id} track={t} />
          ))}
        </ul>
      )}
    </div>
  );
}
