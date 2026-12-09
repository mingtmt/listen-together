import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PLAYLIST_COLORS, PLAYLIST_EMOJIS, usePlaylists } from '@/core/hooks';
import CoverPicker from '../components/CoverPicker';
import { Boombox, Cassette } from '../components/Gadgets';
import { LoadingBar } from '../components/Meters';
import PageHero from '../components/PageHero';
import Window from '../components/Window';
import { pad2 } from '../lib';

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
    <div className='h-grid'>
      <PageHero
        className='h-col-12'
        title='Playlist'
        icon='list'
        headline={
          <>
            Mỗi tâm trạng
            <br />
            một <em>băng cassette.</em>
          </>
        }
        sub='Gom những bài hợp gu thành playlist và mang đến mọi căn phòng.'
        decor={<Boombox className='h-hero-boombox' />}
      >
        <span className='h-stat'>
          <b>{pad2(playlists.length)}</b> playlist
        </span>
      </PageHero>

      <div className='h-col-5'>
        <Window title='Tạo playlist mới' icon='plus' tone='pink'>
          <form onSubmit={submit} className='h-stackform'>
            <div className='h-create-preview'>
              <Cassette
                label={name.trim() || 'Playlist mới'}
                color={color}
                emoji={emoji}
              />
            </div>
            <label className='h-field'>
              <span className='h-label'>Tên playlist</span>
              <input
                className='h-input'
                placeholder='Tên playlist'
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className='h-field'>
              <span className='h-label'>Mô tả</span>
              <input
                className='h-input'
                placeholder='Mô tả (tuỳ chọn)'
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <CoverPicker
              color={color}
              emoji={emoji}
              onColor={setColor}
              onEmoji={setEmoji}
            />
            <button className='h-btn h-btn--lg' disabled={!name.trim()}>
              Tạo playlist
            </button>
          </form>
        </Window>
      </div>

      <div className='h-col-7'>
        <Window title='Kệ băng của bạn' icon='folder'>
          {isLoading ? (
            <LoadingBar label='Đang tải playlist...' />
          ) : playlists.length === 0 ? (
            <div className='h-empty'>
              <Cassette
                label='Trống trơn'
                color='#b9a8ff'
                className='h-empty-tape'
              />
              <p>Chưa có playlist nào. Tạo băng đầu tiên ở bên cạnh nhé!</p>
            </div>
          ) : (
            <ul className='h-tapes'>
              {playlists.map((p, i) => (
                <li key={p.id} className='h-tape-item' data-alt={i % 2}>
                  <Link to={`/playlists/${p.id}`} className='h-tape'>
                    <Cassette
                      label={p.name}
                      color={p.cover?.color ?? '#b9a8ff'}
                      emoji={p.cover?.emoji ?? '🎵'}
                    />
                    <span className='h-tape-name'>{p.name}</span>
                    <span className='h-lcd-chip'>
                      {pad2(p.trackIds.length)} bài
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Window>
      </div>
    </div>
  );
}
