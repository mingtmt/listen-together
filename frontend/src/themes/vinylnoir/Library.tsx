import { useState } from 'react';
import { Heart, ListPlus, Pencil, Play, Search, Trash2 } from 'lucide-react';
import {
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
} from '@/core/hooks';
import { errorMessage } from '@/services/errors';
import type { LibraryTrack, TrackMetadata, TrackPreview } from '@/types';
import TrackMetaForm from './TrackMetaForm';
import { Erratum, Glyph, Note, PageHead, Sleeve } from './ui';
import { pad2 } from './utils';

type Lib = ReturnType<typeof useLibrary>;

/** "Acquisitions": paste a link, preview the sleeve, write the liner notes. */
function Intake({ lib }: { lib: Lib }) {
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

  const save = async (metadata: TrackMetadata) => {
    if (!preview) return;
    try {
      await lib.saveTrack(preview, metadata);
      setPreview(null);
      setUrl('');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <section className='vn-paper vn-intake' aria-labelledby='vn-intake-h'>
      <p className='vn-kicker'>Nhập kho · Acquisitions</p>
      <h2 id='vn-intake-h' className='vn-h3'>
        Thêm một <em>bản thu</em> mới
      </h2>
      <form onSubmit={fetchPreview} className='vn-intake__url'>
        <label className='vn-field'>
          <span className='vn-label'>Link YouTube</span>
          <input
            className='vn-input'
            placeholder='https://youtu.be/...'
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        <button className='vn-btn' disabled={loading || !url.trim()}>
          {loading ? 'Đang tải...' : 'Xem trước'}
        </button>
      </form>
      {error && <Erratum>{error}</Erratum>}
      {preview && (
        <div className='vn-intake__preview'>
          <div className='vn-intake__sleeve'>
            <Sleeve src={preview.thumbnail} />
            <div>
              <p className='vn-kicker'>Bản xem trước</p>
              <p className='vn-intake__title'>{preview.title}</p>
              <p className='vn-intake__author'>{preview.author}</p>
            </div>
          </div>
          {preview.duplicate ? (
            <Erratum>Bài này đã có trong thư viện.</Erratum>
          ) : (
            <TrackMetaForm submitLabel='Lưu vào thư viện' onSubmit={save} />
          )}
        </div>
      )}
    </section>
  );
}

interface RowProps {
  index: number;
  track: LibraryTrack;
  lib: Lib;
  playing: boolean;
  canControl: boolean;
  onPlay: () => void;
  onQueue: () => void;
}

function TrackRow({
  index,
  track,
  lib,
  playing,
  canControl,
  onPlay,
  onQueue,
}: RowProps) {
  const { playlists, addTrack } = usePlaylists();
  const [editing, setEditing] = useState(false);

  return (
    <li className={`vn-row ${playing ? 'is-current' : ''}`}>
      <div className='vn-row__main'>
        <span className='vn-row__no' aria-hidden>
          {pad2(index + 1)}
        </span>
        <Sleeve src={track.thumbnail} className='vn-row__sleeve' />
        <div className='vn-row__text'>
          <p className='vn-row__title'>{trackTitle(track)}</p>
          <p className='vn-row__meta'>
            <span>{track.artist || track.author}</span>
            {track.mood && <em>{track.mood}</em>}
            {playing && <b className='vn-row__live'>đang quay</b>}
          </p>
          {track.tags.length > 0 && (
            <ul className='vn-tags' aria-label='Tags'>
              {track.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
        </div>
        <div className='vn-row__actions'>
          <Glyph label='Phát ngay' disabled={!canControl} onClick={onPlay}>
            <Play size={16} strokeWidth={1.5} />
          </Glyph>
          <Glyph
            label='Thêm vào hàng chờ'
            disabled={!canControl}
            onClick={onQueue}
          >
            <ListPlus size={16} strokeWidth={1.5} />
          </Glyph>
          <Glyph
            label='Yêu thích'
            active={track.favorite}
            onClick={() => lib.toggleFavorite(track.id)}
          >
            <Heart
              size={16}
              strokeWidth={1.5}
              fill={track.favorite ? 'currentColor' : 'none'}
            />
          </Glyph>
          <Glyph
            label='Sửa'
            active={editing}
            onClick={() => setEditing(!editing)}
          >
            <Pencil size={16} strokeWidth={1.5} />
          </Glyph>
          <Glyph
            label='Xoá'
            onClick={() => {
              if (confirm('Xoá bài này khỏi thư viện?'))
                lib.removeTrack(track.id);
            }}
          >
            <Trash2 size={16} strokeWidth={1.5} />
          </Glyph>
          {playlists.length > 0 && (
            <select
              className='vn-select vn-row__pl'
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
        </div>
      </div>
      {track.note && !editing && (
        <blockquote className='vn-row__note'>{track.note}</blockquote>
      )}
      {editing && (
        <div className='vn-paper vn-row__edit'>
          <TrackMetaForm
            idSuffix={track.id}
            initial={track}
            submitLabel='Lưu thay đổi'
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
  const [mood, setMood] = useState('');
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const lib = useLibrary({
    text,
    tag: tag || undefined,
    mood: mood || undefined,
    favoriteOnly,
  });
  const { tracks, filtered, allTags, allMoods, isLoading } = lib;
  const player = usePlayerControls();
  const playingVideo = player.nowPlaying?.id;

  return (
    <div className='vn-spread'>
      <PageHead
        no='01'
        kicker='The Collection'
        title={
          <>
            Thư <em>viện</em>
          </>
        }
        aside={
          <dl className='vn-stats'>
            <div>
              <dt>Bản thu</dt>
              <dd>{pad2(tracks.length)}</dd>
            </div>
            <div>
              <dt>Tags</dt>
              <dd>{pad2(allTags.length)}</dd>
            </div>
          </dl>
        }
      />

      <div className='vn-library'>
        <aside className='vn-library__side'>
          <Intake lib={lib} />
        </aside>

        <div className='vn-library__list'>
          <div className='vn-filters' role='search'>
            <label className='vn-search'>
              <Search size={16} strokeWidth={1.5} aria-hidden />
              <span className='sr-only'>Tìm kiếm</span>
              <input
                className='vn-input'
                placeholder='Tìm bài hát, nghệ sĩ, tag...'
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>

            <div className='vn-chiprow'>
              <span className='vn-label'>Lọc</span>
              <button
                type='button'
                className={`vn-chip ${favoriteOnly ? 'is-on' : ''}`}
                aria-pressed={favoriteOnly}
                onClick={() => setFavoriteOnly(!favoriteOnly)}
              >
                <Heart
                  size={11}
                  strokeWidth={1.5}
                  fill={favoriteOnly ? 'currentColor' : 'none'}
                />{' '}
                Yêu thích
              </button>
              {allTags.map((t) => (
                <button
                  key={t}
                  type='button'
                  className={`vn-chip ${tag === t ? 'is-on' : ''}`}
                  aria-pressed={tag === t}
                  onClick={() => setTag(tag === t ? '' : t)}
                >
                  #{t}
                </button>
              ))}
            </div>
            {allMoods.length > 0 && (
              <div className='vn-chiprow'>
                <span className='vn-label'>Tâm trạng</span>
                {allMoods.map((m) => (
                  <button
                    key={m}
                    type='button'
                    className={`vn-chip is-mood ${mood === m ? 'is-on' : ''}`}
                    aria-pressed={mood === m}
                    onClick={() => setMood(mood === m ? '' : m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
            <p className='vn-filters__count' aria-live='polite'>
              {pad2(filtered.length)} / {pad2(tracks.length)} bản thu
            </p>
          </div>

          {isLoading ? (
            <Note>Đang lật từng đĩa trong thùng...</Note>
          ) : filtered.length === 0 ? (
            <Note>
              {tracks.length === 0
                ? 'Thư viện còn trống. Dán một link YouTube ở bên cạnh để thêm bản thu đầu tiên.'
                : 'Không có bản thu nào khớp bộ lọc này.'}
            </Note>
          ) : (
            <ol className='vn-index'>
              {filtered.map((t, i) => (
                <TrackRow
                  key={t.id}
                  index={i}
                  track={t}
                  lib={lib}
                  playing={playingVideo === t.videoId}
                  canControl={player.canControl}
                  onPlay={() => player.playTracks([t])}
                  onQueue={() => player.addTracks([t])}
                />
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
