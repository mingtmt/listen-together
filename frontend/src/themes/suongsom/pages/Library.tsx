import { useState } from 'react';
import {
  FolderHeart,
  Hash,
  Heart,
  LayoutGrid,
  Link2,
  List,
  ListPlus,
  Music,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Smile,
  Trash2,
} from 'lucide-react';
import {
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
} from '@/core/hooks';
import { errorMessage } from '@/services/errors';
import type { LibraryTrack, TrackPreview } from '@/types';
import { Btn, Confirm, Dialog, Empty, Spinner, Window } from '../parts/ui';
import { cx } from '../parts/cx';
import TrackForm from './TrackForm';

/* ---------------------------------------------------------- add dialog */

function AddDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lib = useLibrary();
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<TrackPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setUrl('');
    setPreview(null);
    setError(null);
    onClose();
  };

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
    <Dialog open={open} title='Thêm bài từ YouTube' onClose={close} wide>
      <form onSubmit={fetchPreview} className='ss-urlbar'>
        <Link2 size={16} aria-hidden />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder='Dán link YouTube, ví dụ https://youtu.be/…'
          aria-label='Link YouTube'
        />
        <Btn type='submit' variant='accent' disabled={loading || !url.trim()}>
          {loading ? 'Đang đọc…' : 'Xem trước'}
        </Btn>
      </form>
      {error && <p className='ss-alert'>{error}</p>}
      {preview && (
        <div className='ss-preview'>
          <div className='ss-preview__head'>
            <img src={preview.thumbnail} alt='' />
            <div>
              <p className='ss-preview__title'>{preview.title}</p>
              <p className='ss-muted'>{preview.author}</p>
            </div>
          </div>
          {preview.duplicate ? (
            <p className='ss-alert'>Bài này đã có trong thư viện của bạn.</p>
          ) : (
            <TrackForm
              submitLabel='Lưu vào thư viện'
              busy={saving}
              onCancel={close}
              onSubmit={async (metadata) => {
                setSaving(true);
                try {
                  await lib.saveTrack(preview, metadata);
                  close();
                } catch (err) {
                  setError(errorMessage(err));
                } finally {
                  setSaving(false);
                }
              }}
            />
          )}
        </div>
      )}
    </Dialog>
  );
}

/* -------------------------------------------------------- track dialog */

function TrackDialog({
  track,
  onClose,
}: {
  track: LibraryTrack | null;
  onClose: () => void;
}) {
  const lib = useLibrary();
  const { playlists, addTrack } = usePlaylists();
  const [confirm, setConfirm] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  if (!track) return null;

  return (
    <>
      <Dialog open title={trackTitle(track)} onClose={onClose} wide>
        <div className='ss-preview__head'>
          <img src={track.thumbnail} alt='' />
          <div>
            <p className='ss-preview__title'>{track.title}</p>
            <p className='ss-muted'>{track.author}</p>
          </div>
        </div>

        {playlists.length > 0 && (
          <div className='ss-addto'>
            <p className='ss-section-label'>Thêm vào playlist</p>
            <div className='ss-chips'>
              {playlists.map((p) => {
                const inside = p.trackIds.includes(track.id);
                return (
                  <button
                    key={p.id}
                    type='button'
                    className={cx('ss-chip', inside && 'is-on')}
                    disabled={inside}
                    onClick={async () => {
                      await addTrack(p.id, track.id);
                      setAdded(p.name);
                    }}
                  >
                    <span aria-hidden>{p.cover?.emoji ?? '🎵'}</span> {p.name}
                    {inside && ' ✓'}
                  </button>
                );
              })}
            </div>
            {added && (
              <p className='ss-muted ss-small' role='status'>
                Đã thêm vào “{added}”.
              </p>
            )}
          </div>
        )}

        <p className='ss-section-label'>Thông tin của bạn</p>
        <TrackForm
          initial={track}
          submitLabel='Lưu thay đổi'
          busy={saving}
          onCancel={onClose}
          onSubmit={async (metadata) => {
            setSaving(true);
            try {
              await lib.updateTrack(track.id, metadata);
              onClose();
            } finally {
              setSaving(false);
            }
          }}
        />
        <div className='ss-danger-zone'>
          <Btn variant='danger' onClick={() => setConfirm(true)}>
            <Trash2 size={15} /> Xoá khỏi thư viện
          </Btn>
        </div>
      </Dialog>
      <Confirm
        open={confirm}
        title='Xoá bài hát?'
        text={`“${trackTitle(track)}” sẽ bị xoá khỏi thư viện và mọi playlist.`}
        confirmLabel='Xoá'
        onConfirm={() => {
          void lib.removeTrack(track.id);
          onClose();
        }}
        onClose={() => setConfirm(false)}
      />
    </>
  );
}

/* ----------------------------------------------------------- list item */

function TrackItem({
  track,
  view,
  onMore,
}: {
  track: LibraryTrack;
  view: 'list' | 'grid';
  onMore: () => void;
}) {
  const lib = useLibrary();
  const player = usePlayerControls();
  const playing = player.nowPlaying?.id === track.videoId;
  const sub = [track.artist || track.author, track.mood]
    .filter(Boolean)
    .join(' · ');

  const actions = (
    <div className='ss-track__actions'>
      <Btn
        icon
        variant='ghost'
        title='Phát ngay'
        disabled={!player.canControl}
        onClick={() => player.playTracks([track])}
      >
        <Play size={15} />
      </Btn>
      <Btn
        icon
        variant='ghost'
        title='Thêm vào hàng chờ'
        disabled={!player.canControl}
        onClick={() => player.addTracks([track])}
      >
        <ListPlus size={15} />
      </Btn>
      <Btn
        icon
        variant='ghost'
        title={track.favorite ? 'Bỏ yêu thích' : 'Yêu thích'}
        className={track.favorite ? 'is-fav' : ''}
        onClick={() => lib.toggleFavorite(track.id)}
      >
        <Heart size={15} fill={track.favorite ? 'currentColor' : 'none'} />
      </Btn>
      <Btn icon variant='ghost' title='Tuỳ chọn' onClick={onMore}>
        <MoreHorizontal size={15} />
      </Btn>
    </div>
  );

  if (view === 'grid') {
    return (
      <li className={cx('ss-tile', playing && 'is-playing')}>
        <button
          type='button'
          className='ss-tile__art'
          onClick={() => player.canControl && player.playTracks([track])}
          aria-label={`Phát ${trackTitle(track)}`}
        >
          <img src={track.thumbnail} alt='' loading='lazy' />
          <span className='ss-tile__play' aria-hidden>
            <Play size={20} />
          </span>
        </button>
        <p className='ss-tile__title' title={trackTitle(track)}>
          {trackTitle(track)}
        </p>
        <p className='ss-tile__sub'>{sub}</p>
        {actions}
      </li>
    );
  }

  return (
    <li className={cx('ss-track', playing && 'is-playing')}>
      <img
        className='ss-track__art'
        src={track.thumbnail}
        alt=''
        loading='lazy'
      />
      <div className='ss-track__meta'>
        <p className='ss-track__title' title={trackTitle(track)}>
          {playing && (
            <span className='ss-eq' aria-label='Đang phát'>
              <i />
              <i />
              <i />
            </span>
          )}
          {trackTitle(track)}
        </p>
        <p className='ss-track__sub'>
          {sub}
          {track.tags.length > 0 && (
            <span className='ss-track__tags'>
              {track.tags.map((t) => (
                <span key={t}>#{t}</span>
              ))}
            </span>
          )}
        </p>
      </div>
      {actions}
    </li>
  );
}

/* ---------------------------------------------------------------- page */

type Place =
  | { kind: 'all' }
  | { kind: 'fav' }
  | { kind: 'tag'; value: string }
  | { kind: 'mood'; value: string };

export default function Library() {
  const [text, setText] = useState('');
  const [place, setPlace] = useState<Place>({ kind: 'all' });
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const { tracks, filtered, allTags, allMoods, isLoading, getTrack } =
    useLibrary({
      text,
      tag: place.kind === 'tag' ? place.value : undefined,
      mood: place.kind === 'mood' ? place.value : undefined,
      favoriteOnly: place.kind === 'fav',
    });
  const favCount = tracks.filter((t) => t.favorite).length;
  const same = (p: Place) => JSON.stringify(p) === JSON.stringify(place);

  const placeBtn = (
    p: Place,
    icon: React.ReactNode,
    label: string,
    count?: number
  ) => (
    <button
      key={label}
      type='button'
      className={cx('ss-place', same(p) && 'is-active')}
      onClick={() => setPlace(p)}
      aria-pressed={same(p)}
    >
      {icon}
      <span className='ss-place__label'>{label}</span>
      {count !== undefined && <span className='ss-place__count'>{count}</span>}
    </button>
  );

  const sidebar = (
    <nav className='ss-places' aria-label='Bộ lọc thư viện'>
      {placeBtn(
        { kind: 'all' },
        <Music size={16} />,
        'Tất cả bài',
        tracks.length
      )}
      {placeBtn(
        { kind: 'fav' },
        <FolderHeart size={16} />,
        'Yêu thích',
        favCount
      )}
      {allTags.length > 0 && <p className='ss-places__head'>Tags</p>}
      {allTags.map((t) =>
        placeBtn({ kind: 'tag', value: t }, <Hash size={16} />, t)
      )}
      {allMoods.length > 0 && <p className='ss-places__head'>Tâm trạng</p>}
      {allMoods.map((m) =>
        placeBtn({ kind: 'mood', value: m }, <Smile size={16} />, m)
      )}
    </nav>
  );

  return (
    <>
      <Window
        title='Thư viện'
        subtitle={`${filtered.length}/${tracks.length} bài`}
        start={
          <Btn
            variant='accent'
            onClick={() => setAdding(true)}
            title='Thêm bài'
          >
            <Plus size={16} /> <span className='ss-hide-sm'>Thêm bài</span>
          </Btn>
        }
        end={
          <>
            <label className={cx('ss-search', searchOpen && 'is-open')}>
              <Search
                size={15}
                aria-hidden
                onClick={() => setSearchOpen(true)}
              />
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => !text && setSearchOpen(false)}
                placeholder='Tìm bài, nghệ sĩ, tag…'
                aria-label='Tìm trong thư viện'
              />
            </label>
            <div
              className='ss-segmented'
              role='group'
              aria-label='Kiểu hiển thị'
            >
              <button
                type='button'
                aria-pressed={view === 'list'}
                className={cx(view === 'list' && 'is-on')}
                onClick={() => setView('list')}
                title='Danh sách'
              >
                <List size={15} />
              </button>
              <button
                type='button'
                aria-pressed={view === 'grid'}
                className={cx(view === 'grid' && 'is-on')}
                onClick={() => setView('grid')}
                title='Lưới'
              >
                <LayoutGrid size={15} />
              </button>
            </div>
          </>
        }
        sidebar={sidebar}
      >
        {isLoading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          tracks.length === 0 ? (
            <Empty
              icon={<Music size={34} />}
              title='Thư viện còn trống'
              text='Dán một link YouTube để thêm bài đầu tiên.'
            >
              <Btn variant='accent' onClick={() => setAdding(true)}>
                <Plus size={16} /> Thêm bài
              </Btn>
            </Empty>
          ) : (
            <Empty
              icon={<Search size={34} />}
              title='Không có bài nào khớp'
              text='Thử từ khoá khác hoặc chọn “Tất cả bài”.'
            />
          )
        ) : (
          <ul className={view === 'grid' ? 'ss-tiles' : 'ss-tracks'}>
            {filtered.map((t) => (
              <TrackItem
                key={t.id}
                track={t}
                view={view}
                onMore={() => setEditing(t.id)}
              />
            ))}
          </ul>
        )}
      </Window>

      <AddDialog open={adding} onClose={() => setAdding(false)} />
      <TrackDialog
        key={editing ?? 'none'}
        track={editing ? (getTrack(editing) ?? null) : null}
        onClose={() => setEditing(null)}
      />
    </>
  );
}
