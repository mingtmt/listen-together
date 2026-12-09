import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PLAYLIST_COLORS, PLAYLIST_EMOJIS, usePlaylists } from '@/core/hooks';
import { btn, card, input, pageTitle } from './styles';

export default function Playlists() {
  const { playlists, isLoading, create } = usePlaylists();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(PLAYLIST_COLORS[0]);
  const [emoji, setEmoji] = useState(PLAYLIST_EMOJIS[0]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await create({ name, description, cover: { color, emoji } });
    setName('');
    setDescription('');
  };

  return (
    <div>
      <h1 className={pageTitle}>Playlist</h1>

      <form onSubmit={submit} className={`${card} mb-6 flex flex-col gap-3`}>
        <div className='flex flex-wrap gap-2'>
          <input
            className={`${input} flex-1 basis-48`}
            placeholder='Tên playlist'
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className={`${input} flex-1 basis-48`}
            placeholder='Mô tả (tuỳ chọn)'
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          {PLAYLIST_COLORS.map((c) => (
            <button
              type='button'
              key={c}
              aria-label={c}
              onClick={() => setColor(c)}
              className={`size-6 rounded-full border-2 ${color === c ? 'border-slate-900' : 'border-transparent'}`}
              style={{ background: c }}
            />
          ))}
          <span className='mx-2' />
          {PLAYLIST_EMOJIS.map((e) => (
            <button
              type='button'
              key={e}
              onClick={() => setEmoji(e)}
              className={`rounded px-1 ${emoji === e ? 'bg-slate-200' : ''}`}
            >
              {e}
            </button>
          ))}
          <button className={`${btn} ml-auto`} disabled={!name.trim()}>
            Tạo playlist
          </button>
        </div>
      </form>

      {isLoading ? (
        <p className='text-slate-500'>Đang tải...</p>
      ) : playlists.length === 0 ? (
        <p className='text-slate-500'>Chưa có playlist nào.</p>
      ) : (
        <ul className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
          {playlists.map((p) => (
            <li key={p.id}>
              <Link
                to={`/playlists/${p.id}`}
                className={`${card} flex items-center gap-3 hover:border-indigo-400`}
              >
                <span
                  className='flex size-12 shrink-0 items-center justify-center rounded-lg text-2xl'
                  style={{ background: p.cover?.color ?? '#e2e8f0' }}
                >
                  {p.cover?.emoji ?? '🎵'}
                </span>
                <span className='min-w-0'>
                  <span className='block truncate font-medium'>{p.name}</span>
                  <span className='block text-sm text-slate-500'>
                    {p.trackIds.length} bài
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
