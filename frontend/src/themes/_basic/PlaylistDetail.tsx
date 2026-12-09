import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Play, Trash2, X } from 'lucide-react';
import {
  PLAYLIST_COLORS,
  PLAYLIST_EMOJIS,
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
} from '@/core/hooks';
import { btn, btnGhost, card, input } from './styles';

export default function PlaylistDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const pl = usePlaylists();
  const { tracks: library } = useLibrary();
  const player = usePlayerControls();
  const [name, setName] = useState<string | null>(null);

  const playlist = pl.getPlaylist(id);
  if (!playlist) {
    return (
      <p>
        Không tìm thấy playlist.{' '}
        <Link className='text-indigo-600 underline' to='/playlists'>
          Quay lại
        </Link>
      </p>
    );
  }

  const tracks = pl.tracksOf(id);
  const addable = library.filter((t) => !playlist.trackIds.includes(t.id));
  const cover = playlist.cover;

  return (
    <div className='flex flex-col gap-4'>
      <div className={`${card} flex flex-col gap-3`}>
        <div className='flex flex-wrap items-center gap-3'>
          <span
            className='flex size-14 items-center justify-center rounded-lg text-3xl'
            style={{ background: cover?.color ?? '#e2e8f0' }}
          >
            {cover?.emoji ?? '🎵'}
          </span>
          <input
            className={`${input} max-w-sm flex-1 text-lg font-bold`}
            value={name ?? playlist.name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              if (name !== null) void pl.update(id, { name });
              setName(null);
            }}
          />
          <button
            className={btn}
            disabled={tracks.length === 0 || !player.canControl}
            onClick={() => player.playTracks(tracks)}
          >
            <Play size={14} /> Phát
          </button>
          <button
            className={btnGhost}
            onClick={async () => {
              if (confirm('Xoá playlist này?')) {
                await pl.remove(id);
                navigate('/playlists');
              }
            }}
          >
            <Trash2 size={14} /> Xoá
          </button>
        </div>
        <input
          className={input}
          placeholder='Mô tả'
          key={playlist.id}
          defaultValue={playlist.description ?? ''}
          onBlur={(e) => pl.update(id, { description: e.target.value })}
        />
        <div className='flex flex-wrap items-center gap-2'>
          {PLAYLIST_COLORS.map((c) => (
            <button
              key={c}
              aria-label={c}
              onClick={() =>
                pl.update(id, {
                  cover: { color: c, emoji: cover?.emoji ?? '🎵' },
                })
              }
              className={`size-6 rounded-full border-2 ${cover?.color === c ? 'border-slate-900' : 'border-transparent'}`}
              style={{ background: c }}
            />
          ))}
          <span className='mx-2' />
          {PLAYLIST_EMOJIS.map((e) => (
            <button
              key={e}
              onClick={() =>
                pl.update(id, {
                  cover: {
                    color: cover?.color ?? PLAYLIST_COLORS[0],
                    emoji: e,
                  },
                })
              }
              className={`rounded px-1 ${cover?.emoji === e ? 'bg-slate-200' : ''}`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      <ul className='flex flex-col gap-2'>
        {tracks.length === 0 && (
          <li className='text-slate-500'>Playlist trống. Thêm bài bên dưới.</li>
        )}
        {tracks.map((t, i) => (
          <li key={t.id} className={`${card} flex items-center gap-3 py-2`}>
            <span className='w-6 text-center text-sm text-slate-400'>
              {i + 1}
            </span>
            <img
              src={t.thumbnail}
              alt=''
              className='h-10 w-16 rounded object-cover'
            />
            <span className='min-w-0 flex-1 truncate'>{trackTitle(t)}</span>
            <button
              className={btnGhost}
              disabled={i === 0}
              onClick={() => pl.moveTrack(id, i, i - 1)}
              title='Lên'
            >
              <ArrowUp size={14} />
            </button>
            <button
              className={btnGhost}
              disabled={i === tracks.length - 1}
              onClick={() => pl.moveTrack(id, i, i + 1)}
              title='Xuống'
            >
              <ArrowDown size={14} />
            </button>
            <button
              className={btnGhost}
              onClick={() => pl.removeTrack(id, t.id)}
              title='Bỏ khỏi playlist'
            >
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>

      {addable.length > 0 && (
        <select
          className='rounded-md border border-slate-300 px-3 py-2 text-sm'
          value=''
          onChange={(e) => e.target.value && pl.addTrack(id, e.target.value)}
        >
          <option value=''>+ Thêm bài từ thư viện...</option>
          {addable.map((t) => (
            <option key={t.id} value={t.id}>
              {trackTitle(t)}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
