import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PLAYLIST_COLORS, PLAYLIST_EMOJIS, usePlaylists } from '@/core/hooks';
import CoverPicker from './CoverPicker';
import { Dialogue, Loading, Say } from './Dialogue';
import { Sprite } from './Pixel';
import { Field, Heading } from './ui';
import { btn, input } from './cls';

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
    <div className='sq-stack'>
      <Heading tag='QUESTS · HÀNH TRÌNH' title='Playlist' icon='map'>
        <span className='sq-count'>{playlists.length} playlist</span>
      </Heading>

      <form onSubmit={submit} className='sq-box sq-box--hi sq-panel'>
        <Dialogue
          className='sq-panel__say'
          heart={false}
          text='Mỗi playlist là một cuộn nhiệm vụ. Hãy đặt tên cho hành trình mới.'
        />
        <div className='sq-inline'>
          <Field label='Tên playlist' className='sq-grow'>
            <input
              className={input}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label='Mô tả (tuỳ chọn)' className='sq-grow'>
            <input
              className={input}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
        </div>
        <CoverPicker
          color={color}
          emoji={emoji}
          onColor={setColor}
          onEmoji={setEmoji}
        />
        <div className='sq-form__actions'>
          <button className={btn} disabled={!name.trim()}>
            Tạo playlist
          </button>
        </div>
      </form>

      {isLoading ? (
        <Loading>Đang mở các cuộn giấy...</Loading>
      ) : playlists.length === 0 ? (
        <Say tone='dim'>Chưa có playlist nào.</Say>
      ) : (
        <ul className='sq-scrolls'>
          {playlists.map((p, i) => (
            <li key={p.id}>
              <Link to={`/playlists/${p.id}`} className='sq-box sq-scroll'>
                <span
                  className='sq-scroll__emblem'
                  style={{ background: p.cover?.color ?? '#3a1f94' }}
                  aria-hidden
                >
                  {p.cover?.emoji ?? '🎵'}
                </span>
                <span className='sq-scroll__text'>
                  <span className='sq-scroll__q'>
                    <Sprite name='scroll' px={2} className='mr-1 inline-block' />
                    QUEST {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className='sq-scroll__name'>{p.name}</span>
                  <span className='sq-stats'>
                    {p.trackIds.length} bài
                    {p.description ? ` · ${p.description}` : ''}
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
