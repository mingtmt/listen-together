import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PLAYLIST_COLORS, PLAYLIST_EMOJIS, usePlaylists } from '@/core/hooks';
import Lp from './Lp';
import { Note, PageHead } from './ui';
import { catalogNo, pad2 } from './utils';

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
    <div className='vn-spread'>
      <PageHead
        no='02'
        kicker='Records'
        title={
          <>
            Play<em>list</em>
          </>
        }
        aside={
          <dl className='vn-stats'>
            <div>
              <dt>Đĩa</dt>
              <dd>{pad2(playlists.length)}</dd>
            </div>
          </dl>
        }
      />

      <div className='vn-library'>
        <aside className='vn-library__side'>
          <form
            onSubmit={submit}
            className='vn-paper vn-intake'
            aria-labelledby='vn-press-h'
          >
            <p className='vn-kicker'>Xưởng ép đĩa · Pressing plant</p>
            <h2 id='vn-press-h' className='vn-h3'>
              Ép một <em>đĩa mới</em>
            </h2>
            <label className='vn-field'>
              <span className='vn-label'>Tên playlist</span>
              <input
                className='vn-input'
                placeholder='Ví dụ: Mưa đêm'
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className='vn-field'>
              <span className='vn-label'>Mô tả (tuỳ chọn)</span>
              <input
                className='vn-input'
                placeholder='Vài dòng liner notes'
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <fieldset className='vn-pick'>
              <legend className='vn-label'>Màu bìa</legend>
              {PLAYLIST_COLORS.map((c) => (
                <button
                  type='button'
                  key={c}
                  aria-label={`Màu ${c}`}
                  aria-pressed={color === c}
                  onClick={() => setColor(c)}
                  className={`vn-swatch ${color === c ? 'is-on' : ''}`}
                  style={{ background: c }}
                />
              ))}
            </fieldset>
            <fieldset className='vn-pick'>
              <legend className='vn-label'>Biểu tượng</legend>
              {PLAYLIST_EMOJIS.map((e) => (
                <button
                  type='button'
                  key={e}
                  aria-pressed={emoji === e}
                  onClick={() => setEmoji(e)}
                  className={`vn-emoji ${emoji === e ? 'is-on' : ''}`}
                >
                  {e}
                </button>
              ))}
            </fieldset>
            <div className='vn-intake__preview-lp'>
              <Lp
                cover={{ color, emoji }}
                catalog={catalogNo(playlists.length)}
                withDisc={false}
              />
              <button className='vn-btn' disabled={!name.trim()}>
                Tạo playlist
              </button>
            </div>
          </form>
        </aside>

        <div className='vn-library__list'>
          {isLoading ? (
            <Note>Đang lục thùng đĩa...</Note>
          ) : playlists.length === 0 ? (
            <Note>
              Chưa có playlist nào. Hãy ép chiếc đĩa đầu tiên của bạn.
            </Note>
          ) : (
            <ul className='vn-lpgrid'>
              {playlists.map((p, i) => (
                <li key={p.id}>
                  <Link to={`/playlists/${p.id}`} className='vn-lpcard'>
                    <Lp cover={p.cover} catalog={catalogNo(i)} />
                    <span className='vn-lpcard__name'>{p.name}</span>
                    <span className='vn-lpcard__meta'>
                      {p.trackIds.length} bài
                      {p.description ? ` · ${p.description}` : ''}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
