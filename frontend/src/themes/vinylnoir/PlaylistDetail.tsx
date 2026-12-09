import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  PLAYLIST_COLORS,
  PLAYLIST_EMOJIS,
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
} from '@/core/hooks';
import type { LibraryTrack } from '@/types';
import Lp from './Lp';
import { Glyph, Note, Sleeve } from './ui';
import { catalogNo, sideSplit } from './utils';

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
      <div className='vn-spread'>
        <Note>
          Không tìm thấy playlist này.{' '}
          <Link className='vn-link' to='/playlists'>
            Quay lại Records
          </Link>
        </Note>
      </div>
    );
  }

  const tracks = pl.tracksOf(id);
  const addable = library.filter((t) => !playlist.trackIds.includes(t.id));
  const cover = playlist.cover;
  const catalog = catalogNo(pl.playlists.findIndex((p) => p.id === id));
  const split = sideSplit(tracks.length);

  const renderTrack = (t: LibraryTrack, i: number) => {
    const side = i < split ? 'A' : 'B';
    const n = i < split ? i + 1 : i - split + 1;
    return (
      <li key={t.id} className='vn-row vn-row--liner'>
        <div className='vn-row__main'>
          <span className='vn-row__no' aria-hidden>
            {side}
            {n}
          </span>
          <Sleeve src={t.thumbnail} className='vn-row__sleeve' />
          <div className='vn-row__text'>
            <p className='vn-row__title'>{trackTitle(t)}</p>
            <p className='vn-row__meta'>
              <span>{t.artist || t.author}</span>
              {t.mood && <em>{t.mood}</em>}
            </p>
          </div>
          <div className='vn-row__actions'>
            <Glyph
              label='Lên'
              disabled={i === 0}
              onClick={() => pl.moveTrack(id, i, i - 1)}
            >
              <ArrowUp size={16} strokeWidth={1.5} />
            </Glyph>
            <Glyph
              label='Xuống'
              disabled={i === tracks.length - 1}
              onClick={() => pl.moveTrack(id, i, i + 1)}
            >
              <ArrowDown size={16} strokeWidth={1.5} />
            </Glyph>
            <Glyph
              label='Bỏ khỏi playlist'
              onClick={() => pl.removeTrack(id, t.id)}
            >
              <X size={16} strokeWidth={1.5} />
            </Glyph>
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className='vn-spread'>
      <Link to='/playlists' className='vn-back'>
        <ArrowLeft size={14} strokeWidth={1.5} aria-hidden /> Records
      </Link>

      <header className='vn-liner'>
        <Lp cover={cover} catalog={catalog} className='vn-liner__lp' />
        <div className='vn-liner__text'>
          <p className='vn-kicker'>
            {catalog} · Liner notes · {tracks.length} bài
          </p>
          <label className='sr-only' htmlFor='vn-pl-name'>
            Tên playlist
          </label>
          <input
            id='vn-pl-name'
            className='vn-liner__name'
            value={name ?? playlist.name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              if (name !== null && name.trim()) void pl.update(id, { name });
              setName(null);
            }}
          />
          <label className='sr-only' htmlFor='vn-pl-desc'>
            Mô tả
          </label>
          <input
            id='vn-pl-desc'
            className='vn-liner__desc'
            placeholder='Thêm vài dòng liner notes...'
            key={playlist.id}
            defaultValue={playlist.description ?? ''}
            onBlur={(e) => pl.update(id, { description: e.target.value })}
          />
          <div className='vn-liner__actions'>
            <button
              className='vn-btn'
              disabled={tracks.length === 0 || !player.canControl}
              onClick={() => player.playTracks(tracks)}
            >
              <Play size={14} strokeWidth={1.5} fill='currentColor' /> Phát tất
              cả
            </button>
            <button
              className='vn-btn vn-btn--ghost'
              onClick={async () => {
                if (confirm('Xoá playlist này?')) {
                  await pl.remove(id);
                  navigate('/playlists');
                }
              }}
            >
              <Trash2 size={14} strokeWidth={1.5} /> Xoá
            </button>
          </div>
          <div className='vn-liner__pick'>
            <div className='vn-pick' role='group' aria-label='Màu bìa'>
              {PLAYLIST_COLORS.map((c) => (
                <button
                  key={c}
                  type='button'
                  aria-label={`Màu ${c}`}
                  aria-pressed={cover?.color === c}
                  onClick={() =>
                    pl.update(id, {
                      cover: { color: c, emoji: cover?.emoji ?? '🎵' },
                    })
                  }
                  className={`vn-swatch ${cover?.color === c ? 'is-on' : ''}`}
                  style={{ background: c }}
                />
              ))}
            </div>
            <div className='vn-pick' role='group' aria-label='Biểu tượng'>
              {PLAYLIST_EMOJIS.map((e) => (
                <button
                  key={e}
                  type='button'
                  aria-pressed={cover?.emoji === e}
                  onClick={() =>
                    pl.update(id, {
                      cover: {
                        color: cover?.color ?? PLAYLIST_COLORS[0],
                        emoji: e,
                      },
                    })
                  }
                  className={`vn-emoji ${cover?.emoji === e ? 'is-on' : ''}`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className='vn-sides'>
        {tracks.length === 0 ? (
          <Note>Playlist còn trống. Thêm bài từ thùng đĩa bên dưới.</Note>
        ) : (
          <>
            <section aria-labelledby='vn-side-a'>
              <h2 id='vn-side-a' className='vn-side'>
                <span>Side A</span>
                <i aria-hidden />
              </h2>
              <ol className='vn-index'>
                {tracks.slice(0, split).map((t, i) => renderTrack(t, i))}
              </ol>
            </section>
            {tracks.length > split && (
              <section aria-labelledby='vn-side-b'>
                <h2 id='vn-side-b' className='vn-side'>
                  <span>Side B</span>
                  <i aria-hidden />
                </h2>
                <ol className='vn-index'>
                  {tracks.slice(split).map((t, i) => renderTrack(t, i + split))}
                </ol>
              </section>
            )}
          </>
        )}
      </div>

      {addable.length > 0 && (
        <section className='vn-crate' aria-labelledby='vn-crate-h'>
          <p className='vn-kicker'>Thùng đĩa · From the crate</p>
          <h2 id='vn-crate-h' className='vn-h3'>
            Thêm bài từ <em>thư viện</em>
          </h2>
          <ul className='vn-crate__list'>
            {addable.map((t) => (
              <li key={t.id}>
                <Sleeve src={t.thumbnail} className='vn-crate__sleeve' />
                <span className='vn-crate__title'>{trackTitle(t)}</span>
                <Glyph
                  label={`Thêm ${trackTitle(t)}`}
                  onClick={() => pl.addTrack(id, t.id)}
                >
                  <Plus size={16} strokeWidth={1.5} />
                </Glyph>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
