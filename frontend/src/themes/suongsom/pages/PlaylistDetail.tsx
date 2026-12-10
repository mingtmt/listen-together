import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ListPlus,
  Palette,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import {
  PLAYLIST_COLORS,
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
} from '@/core/hooks';
import { Btn, Confirm, Dialog, Empty, Window } from '../parts/ui';
import { cx } from '../parts/cx';
import CoverPicker from './CoverPicker';

export default function PlaylistDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const pl = usePlaylists();
  const { tracks: library } = useLibrary();
  const player = usePlayerControls();
  const [name, setName] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [filter, setFilter] = useState('');

  const playlist = pl.getPlaylist(id);
  const back = (
    <Btn
      icon
      variant='ghost'
      title='Quay lại Playlist'
      onClick={() => navigate('/playlists')}
    >
      <ArrowLeft size={17} />
    </Btn>
  );

  if (!playlist) {
    return (
      <Window title='Playlist' start={back}>
        <Empty
          icon={<X size={34} />}
          title='Không tìm thấy playlist'
          text='Có thể playlist đã bị xoá.'
        >
          <Link className='ss-link' to='/playlists'>
            Về danh sách playlist
          </Link>
        </Empty>
      </Window>
    );
  }

  const tracks = pl.tracksOf(id);
  const cover = playlist.cover ?? { color: PLAYLIST_COLORS[0], emoji: '🎵' };
  const addable = library.filter(
    (t) =>
      !playlist.trackIds.includes(t.id) &&
      (!filter.trim() ||
        trackTitle(t).toLowerCase().includes(filter.trim().toLowerCase()))
  );
  const playing = new Set(player.nowPlaying ? [player.nowPlaying.id] : []);

  return (
    <>
      <Window
        title={playlist.name}
        subtitle={`${tracks.length} bài`}
        start={back}
        end={
          <Btn
            icon
            variant='ghost'
            title='Xoá playlist'
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={16} />
          </Btn>
        }
      >
        <div
          className='ss-hero'
          style={{ '--ss-cover': cover.color } as React.CSSProperties}
        >
          <button
            type='button'
            className='ss-cover ss-cover--xl'
            style={{ background: cover.color }}
            onClick={() => setPicking(true)}
            aria-label='Đổi bìa'
          >
            {cover.emoji}
            <span className='ss-cover__edit' aria-hidden>
              <Palette size={14} />
            </span>
          </button>
          <div className='ss-hero__meta'>
            <input
              className='ss-hero__name'
              aria-label='Tên playlist'
              value={name ?? playlist.name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => {
                if (name !== null && name.trim() && name !== playlist.name)
                  void pl.update(id, { name });
                setName(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
            <input
              key={playlist.id + (playlist.description ?? '')}
              className='ss-hero__desc'
              aria-label='Mô tả'
              placeholder='Thêm mô tả…'
              defaultValue={playlist.description ?? ''}
              maxLength={1000}
              onBlur={(e) =>
                e.target.value !== (playlist.description ?? '') &&
                pl.update(id, { description: e.target.value })
              }
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
            <div className='ss-hero__actions'>
              <Btn
                variant='accent'
                disabled={!tracks.length || !player.canControl}
                onClick={() => player.playTracks(tracks)}
              >
                <Play size={15} /> Phát tất cả
              </Btn>
              <Btn
                disabled={!tracks.length || !player.canControl}
                onClick={() =>
                  player.playTracks([...tracks].sort(() => Math.random() - 0.5))
                }
              >
                <Shuffle size={15} /> Phát ngẫu nhiên
              </Btn>
              <Btn onClick={() => setAdding(true)}>
                <Plus size={15} /> Thêm bài
              </Btn>
            </div>
          </div>
        </div>

        {tracks.length === 0 ? (
          <Empty
            icon={<ListPlus size={34} />}
            title='Playlist còn trống'
            text='Thêm bài từ thư viện của bạn.'
          >
            <Btn variant='accent' onClick={() => setAdding(true)}>
              <Plus size={16} /> Thêm bài
            </Btn>
          </Empty>
        ) : (
          <ol className='ss-tracks ss-tracks--numbered'>
            {tracks.map((t, i) => (
              <li
                key={t.id}
                className={cx(
                  'ss-track',
                  playing.has(t.videoId) && 'is-playing'
                )}
              >
                <span className='ss-track__num'>{i + 1}</span>
                <img
                  className='ss-track__art'
                  src={t.thumbnail}
                  alt=''
                  loading='lazy'
                />
                <div className='ss-track__meta'>
                  <p className='ss-track__title'>{trackTitle(t)}</p>
                  <p className='ss-track__sub'>{t.artist || t.author}</p>
                </div>
                <div className='ss-track__actions'>
                  <Btn
                    icon
                    variant='ghost'
                    title='Phát từ bài này'
                    disabled={!player.canControl}
                    onClick={() => player.playTracks(tracks.slice(i))}
                  >
                    <Play size={15} />
                  </Btn>
                  <Btn
                    icon
                    variant='ghost'
                    title='Lên'
                    disabled={i === 0}
                    onClick={() => pl.moveTrack(id, i, i - 1)}
                  >
                    <ArrowUp size={15} />
                  </Btn>
                  <Btn
                    icon
                    variant='ghost'
                    title='Xuống'
                    disabled={i === tracks.length - 1}
                    onClick={() => pl.moveTrack(id, i, i + 1)}
                  >
                    <ArrowDown size={15} />
                  </Btn>
                  <Btn
                    icon
                    variant='ghost'
                    title='Bỏ khỏi playlist'
                    onClick={() => pl.removeTrack(id, t.id)}
                  >
                    <X size={15} />
                  </Btn>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Window>

      <Dialog
        open={picking}
        title='Bìa playlist'
        onClose={() => setPicking(false)}
      >
        <CoverPicker
          value={cover}
          onChange={(c) => pl.update(id, { cover: c })}
        />
        <div className='ss-form__actions'>
          <Btn variant='accent' onClick={() => setPicking(false)}>
            Xong
          </Btn>
        </div>
      </Dialog>

      <Dialog
        open={adding}
        title='Thêm bài từ thư viện'
        onClose={() => setAdding(false)}
        wide
      >
        <label className='ss-urlbar'>
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder='Lọc theo tên…'
            aria-label='Lọc bài'
          />
        </label>
        {addable.length === 0 ? (
          <p className='ss-muted'>
            {library.length
              ? 'Không còn bài nào để thêm.'
              : 'Thư viện của bạn đang trống.'}
          </p>
        ) : (
          <ul className='ss-tracks ss-tracks--compact'>
            {addable.map((t) => (
              <li key={t.id} className='ss-track'>
                <img
                  className='ss-track__art'
                  src={t.thumbnail}
                  alt=''
                  loading='lazy'
                />
                <div className='ss-track__meta'>
                  <p className='ss-track__title'>{trackTitle(t)}</p>
                  <p className='ss-track__sub'>{t.artist || t.author}</p>
                </div>
                <Btn onClick={() => pl.addTrack(id, t.id)}>
                  <Plus size={14} /> Thêm
                </Btn>
              </li>
            ))}
          </ul>
        )}
      </Dialog>

      <Confirm
        open={confirmDelete}
        title='Xoá playlist?'
        text={`“${playlist.name}” sẽ bị xoá. Các bài trong thư viện vẫn giữ nguyên.`}
        confirmLabel='Xoá playlist'
        onConfirm={async () => {
          await pl.remove(id);
          navigate('/playlists');
        }}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
