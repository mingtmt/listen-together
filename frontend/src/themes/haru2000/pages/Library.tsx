import { useState } from 'react';
import { ListPlus, Pencil, Play, Search, Star, Trash2 } from 'lucide-react';
import {
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
} from '@/core/hooks';
import type { LibraryTrack } from '@/types';
import AddTrack from '../components/AddTrack';
import { Cassette, Cd, FolderHeart, NoteGlyph } from '../components/Gadgets';
import { LoadingBar } from '../components/Meters';
import PageHero from '../components/PageHero';
import Thumb from '../components/Thumb';
import TrackMetaForm from '../components/TrackMetaForm';
import Window from '../components/Window';
import { pad2 } from '../lib';

function TrackRow({ track, index }: { track: LibraryTrack; index: number }) {
  const lib = useLibrary();
  const player = usePlayerControls();
  const { playlists, addTrack } = usePlaylists();
  const [editing, setEditing] = useState(false);
  const current = player.nowPlaying?.id === track.videoId;
  const title = trackTitle(track);

  return (
    <li className='h-row' data-active={current}>
      <div className='h-row-main'>
        <span className='h-row-num'>
          {current ? <NoteGlyph className='h-row-note' /> : pad2(index + 1)}
        </span>
        <Thumb src={track.thumbnail} />
        <div className='h-row-info'>
          <p className='h-row-title'>{title}</p>
          <p className='h-row-sub'>
            {track.artist || track.author}
            {track.mood && ` · ${track.mood}`}
          </p>
          {track.tags.length > 0 && (
            <p className='h-chips'>
              {track.tags.map((t) => (
                <span key={t} className='h-chip'>
                  #{t}
                </span>
              ))}
            </p>
          )}
        </div>
        <button
          type='button'
          className='h-star'
          data-on={track.favorite}
          aria-pressed={track.favorite}
          aria-label={
            track.favorite ? `Bỏ yêu thích ${title}` : `Yêu thích ${title}`
          }
          title='Yêu thích'
          onClick={() => lib.toggleFavorite(track.id)}
        >
          <Star size={20} fill={track.favorite ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className='h-row-actions'>
        <button
          type='button'
          className='h-btn h-btn--sm'
          disabled={!player.canControl}
          onClick={() => player.playTracks([track])}
          aria-label={`Phát ${title}`}
        >
          <Play size={14} fill='currentColor' aria-hidden='true' /> Phát
        </button>
        <button
          type='button'
          className='h-btn h-btn--ghost h-btn--sm h-btn--icon'
          disabled={!player.canControl}
          onClick={() => player.addTracks([track])}
          aria-label={`Thêm ${title} vào hàng chờ`}
          title='Thêm vào hàng chờ'
        >
          <ListPlus size={15} aria-hidden='true' />
        </button>
        <button
          type='button'
          className='h-btn h-btn--ghost h-btn--sm h-btn--icon'
          onClick={() => setEditing(!editing)}
          aria-expanded={editing}
          aria-label={`Sửa ${title}`}
          title='Sửa'
        >
          <Pencil size={15} aria-hidden='true' />
        </button>
        <button
          type='button'
          className='h-btn h-btn--ghost h-btn--sm h-btn--icon h-btn--danger'
          aria-label={`Xoá ${title}`}
          title='Xoá'
          onClick={() => {
            if (confirm('Xoá bài này khỏi thư viện?'))
              lib.removeTrack(track.id);
          }}
        >
          <Trash2 size={15} aria-hidden='true' />
        </button>
        {playlists.length > 0 && (
          <select
            className='h-select h-select--sm'
            value=''
            aria-label={`Thêm ${title} vào playlist`}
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
      {track.note && !editing && (
        <p className='h-row-note-text'>“{track.note}”</p>
      )}
      {editing && (
        <div className='h-row-edit'>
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

function FavoriteWindow() {
  const { tracks } = useLibrary();
  const player = usePlayerControls();
  const favs = tracks.filter((t) => t.favorite);
  const first = favs[0];

  return (
    <Window
      title='Favorite Track'
      icon='star'
      tone='pink'
      bodyClassName='h-fav-body'
    >
      <Cassette
        label={first ? trackTitle(first) : 'Chưa có bài yêu thích'}
        color='#ff74b1'
        emoji='⭐'
        spinning={player.isPlaying && first?.videoId === player.nowPlaying?.id}
        className='h-fav-tape'
      />
      <p className='h-muted'>
        {favs.length > 0
          ? `${favs.length} bài được gắn sao.`
          : 'Bấm ngôi sao ở mỗi bài để lưu vào đây.'}
      </p>
      <button
        type='button'
        className='h-btn h-btn--ghost'
        disabled={favs.length === 0 || !player.canControl}
        onClick={() => player.playTracks(favs)}
      >
        <Play size={14} fill='currentColor' aria-hidden='true' /> Phát yêu thích
      </button>
    </Window>
  );
}

export default function Library() {
  const [text, setText] = useState('');
  const [tag, setTag] = useState('');
  const [mood, setMood] = useState('');
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const { tracks, filtered, allTags, allMoods, isLoading } = useLibrary({
    text,
    tag: tag || undefined,
    mood: mood || undefined,
    favoriteOnly,
  });
  const favCount = tracks.filter((t) => t.favorite).length;

  return (
    <div className='h-grid'>
      <PageHero
        className='h-col-12'
        title='Thư viện của tôi'
        icon='music'
        headline={
          <>
            Nhạc của bạn,
            <br />
            luôn <em>sẵn sàng.</em>
          </>
        }
        sub='Dán link YouTube, gắn nhãn tâm trạng và nghe lại bất cứ lúc nào.'
        decor={
          <>
            <Cd className='h-hero-cd' size={120} spinning />
            <FolderHeart className='h-hero-folder' />
          </>
        }
      >
        <span className='h-stat'>
          <b>{pad2(tracks.length)}</b> bài
        </span>
        <span className='h-stat h-stat--pink'>
          <b>{pad2(favCount)}</b> yêu thích
        </span>
      </PageHero>

      <div className='h-col-5 h-stack'>
        <AddTrack />

        <Window title='Tìm kiếm & bộ lọc' icon='search'>
          <div className='h-filters'>
            <label className='h-field'>
              <span className='h-label'>Tìm kiếm</span>
              <span className='h-input-icon'>
                <Search size={16} aria-hidden='true' />
                <input
                  className='h-input'
                  placeholder='Tìm bài hát, nghệ sĩ, tag...'
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </span>
            </label>
            <div className='h-filters-row'>
              <label className='h-field'>
                <span className='h-label'>Tag</span>
                <select
                  className='h-select'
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
              </label>
              <label className='h-field'>
                <span className='h-label'>Tâm trạng</span>
                <select
                  className='h-select'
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
              </label>
            </div>
            <label className='h-fav'>
              <input
                type='checkbox'
                checked={favoriteOnly}
                onChange={(e) => setFavoriteOnly(e.target.checked)}
              />
              <span className='h-fav-box'>
                <Star
                  size={16}
                  fill={favoriteOnly ? 'currentColor' : 'none'}
                  aria-hidden='true'
                />
                Chỉ yêu thích
              </span>
            </label>
          </div>
        </Window>

        <FavoriteWindow />
      </div>

      <div className='h-col-7'>
        <Window
          title='Playlist.mp3'
          icon='list'
          actions={
            <span className='h-lcd-chip' aria-live='polite'>
              {pad2(filtered.length)}/{pad2(tracks.length)} bài
            </span>
          }
        >
          {isLoading ? (
            <LoadingBar label='Đang tải thư viện...' />
          ) : filtered.length === 0 ? (
            <div className='h-empty'>
              <Cd size={84} className='h-empty-cd' />
              <p>
                {tracks.length === 0
                  ? 'Thư viện trống. Hãy dán link YouTube để thêm bài đầu tiên.'
                  : 'Không có bài nào khớp bộ lọc.'}
              </p>
            </div>
          ) : (
            <ul className='h-rows'>
              {filtered.map((t, i) => (
                <TrackRow key={t.id} track={t} index={i} />
              ))}
            </ul>
          )}
        </Window>
      </div>
    </div>
  );
}
