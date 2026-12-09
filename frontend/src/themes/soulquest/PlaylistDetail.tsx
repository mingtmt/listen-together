import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  PLAYLIST_COLORS,
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
} from '@/core/hooks';
import CoverPicker from './CoverPicker';
import { Say } from './Dialogue';
import { Sprite } from './Pixel';
import { Field } from './ui';
import { btn, btnGhostSm, btnIcon, input } from './cls';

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
      <div className='sq-stack'>
        <Say tone='bad'>Không tìm thấy playlist.</Say>
        <Link className={btnGhostSm} to='/playlists'>
          Quay lại
        </Link>
      </div>
    );
  }

  const tracks = pl.tracksOf(id);
  const addable = library.filter((t) => !playlist.trackIds.includes(t.id));
  const cover = playlist.cover;

  return (
    <div className='sq-stack'>
      <Link to='/playlists' className='sq-back'>
        ◄ QUESTS
      </Link>

      <section className='sq-box sq-box--hi sq-panel sq-quest'>
        <div className='sq-quest__top'>
          <span
            className='sq-scroll__emblem sq-scroll__emblem--lg'
            style={{ background: cover?.color ?? '#3a1f94' }}
            aria-hidden
          >
            {cover?.emoji ?? '🎵'}
          </span>
          <Field label='Tên playlist' className='sq-grow'>
            <input
              className={`${input} sq-input--title`}
              value={name ?? playlist.name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => {
                if (name !== null) void pl.update(id, { name });
                setName(null);
              }}
            />
          </Field>
        </div>
        <div className='sq-quest__actions'>
          <button
            className={btn}
            disabled={tracks.length === 0 || !player.canControl}
            onClick={() => player.playTracks(tracks)}
          >
            <Sprite name='play' px={3} /> Phát tất cả
          </button>
          <button
            className={btnGhostSm}
            onClick={async () => {
              if (confirm('Xoá playlist này?')) {
                await pl.remove(id);
                navigate('/playlists');
              }
            }}
          >
            <Sprite name='trash' px={2} /> Xoá
          </button>
        </div>
        <Field label='Mô tả'>
          <input
            className={input}
            key={playlist.id}
            defaultValue={playlist.description ?? ''}
            onBlur={(e) => pl.update(id, { description: e.target.value })}
          />
        </Field>
        <CoverPicker
          color={cover?.color}
          emoji={cover?.emoji}
          onColor={(c) =>
            pl.update(id, { cover: { color: c, emoji: cover?.emoji ?? '🎵' } })
          }
          onEmoji={(e) =>
            pl.update(id, {
              cover: { color: cover?.color ?? PLAYLIST_COLORS[0], emoji: e },
            })
          }
        />
      </section>

      <section aria-label='Các chặng'>
        <p className='sq-eyebrow mb-3'>
          CÁC CHẶNG · {tracks.length} BÀI
        </p>
        {tracks.length === 0 ? (
          <Say tone='dim'>Playlist trống. Thêm bài bên dưới.</Say>
        ) : (
          <ol className='sq-steps'>
            {tracks.map((t, i) => (
              <li key={t.id} className='sq-box sq-step'>
                <span className='sq-step__n'>{String(i + 1).padStart(2, '0')}</span>
                <img src={t.thumbnail} alt='' className='sq-step__img' />
                <span className='sq-step__title'>{trackTitle(t)}</span>
                <span className='sq-step__btns'>
                  <button
                    className={btnIcon}
                    disabled={i === 0}
                    onClick={() => pl.moveTrack(id, i, i - 1)}
                    title='Lên'
                    aria-label='Lên'
                  >
                    <Sprite name='up' px={3} />
                  </button>
                  <button
                    className={btnIcon}
                    disabled={i === tracks.length - 1}
                    onClick={() => pl.moveTrack(id, i, i + 1)}
                    title='Xuống'
                    aria-label='Xuống'
                  >
                    <Sprite name='down' px={3} />
                  </button>
                  <button
                    className={btnIcon}
                    onClick={() => pl.removeTrack(id, t.id)}
                    title='Bỏ khỏi playlist'
                    aria-label='Bỏ khỏi playlist'
                  >
                    <Sprite name='cross' px={3} />
                  </button>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {addable.length > 0 && (
        <Field label='Thêm bài từ thư viện'>
          <select
            className='sq-input sq-select'
            value=''
            onChange={(e) => e.target.value && pl.addTrack(id, e.target.value)}
          >
            <option value=''>+ Chọn một bài...</option>
            {addable.map((t) => (
              <option key={t.id} value={t.id}>
                {trackTitle(t)}
              </option>
            ))}
          </select>
        </Field>
      )}
    </div>
  );
}
