import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, Play, Trash2, X } from 'lucide-react';
import {
  PLAYLIST_COLORS,
  trackTitle,
  useLibrary,
  usePlayerControls,
  usePlaylists,
} from '@/core/hooks';
import CoverPicker from '../components/CoverPicker';
import { Cassette, Cd } from '../components/Gadgets';
import Thumb from '../components/Thumb';
import Window from '../components/Window';
import { pad2 } from '../lib';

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
      <Window title='Không tìm thấy' icon='folder' tone='pink'>
        <div className='h-empty'>
          <Cd size={84} className='h-empty-cd' />
          <p>Không tìm thấy playlist này.</p>
          <Link className='h-btn' to='/playlists'>
            <ArrowLeft size={14} aria-hidden='true' /> Quay lại
          </Link>
        </div>
      </Window>
    );
  }

  const tracks = pl.tracksOf(id);
  const addable = library.filter((t) => !playlist.trackIds.includes(t.id));
  const cover = playlist.cover;

  return (
    <div className='h-grid'>
      <div className='h-col-12'>
        <Link to='/playlists' className='h-back'>
          <ArrowLeft size={15} aria-hidden='true' /> Tất cả playlist
        </Link>
      </div>

      <div className='h-col-5'>
        <Window title={`${playlist.name}.pl`} icon='folder' tone='pink'>
          <div className='h-stackform'>
            <div className='h-create-preview'>
              <Cassette
                label={name ?? playlist.name}
                color={cover?.color ?? '#b9a8ff'}
                emoji={cover?.emoji ?? '🎵'}
                spinning={
                  player.isPlaying &&
                  tracks.some((t) => t.videoId === player.nowPlaying?.id)
                }
              />
            </div>
            <label className='h-field'>
              <span className='h-label'>Tên playlist</span>
              <input
                className='h-input h-input--title'
                value={name ?? playlist.name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => {
                  if (name !== null) void pl.update(id, { name });
                  setName(null);
                }}
              />
            </label>
            <label className='h-field'>
              <span className='h-label'>Mô tả</span>
              <input
                className='h-input'
                placeholder='Mô tả'
                key={playlist.id}
                defaultValue={playlist.description ?? ''}
                onBlur={(e) => pl.update(id, { description: e.target.value })}
              />
            </label>
            <CoverPicker
              color={cover?.color}
              emoji={cover?.emoji}
              onColor={(c) =>
                pl.update(id, {
                  cover: { color: c, emoji: cover?.emoji ?? '🎵' },
                })
              }
              onEmoji={(e) =>
                pl.update(id, {
                  cover: {
                    color: cover?.color ?? PLAYLIST_COLORS[0],
                    emoji: e,
                  },
                })
              }
            />
            <div className='h-actions h-actions--split'>
              <button
                type='button'
                className='h-btn'
                disabled={tracks.length === 0 || !player.canControl}
                onClick={() => player.playTracks(tracks)}
              >
                <Play size={14} fill='currentColor' aria-hidden='true' /> Phát
                tất cả
              </button>
              <button
                type='button'
                className='h-btn h-btn--ghost h-btn--danger'
                onClick={async () => {
                  if (confirm('Xoá playlist này?')) {
                    await pl.remove(id);
                    navigate('/playlists');
                  }
                }}
              >
                <Trash2 size={14} aria-hidden='true' /> Xoá
              </button>
            </div>
          </div>
        </Window>
      </div>

      <div className='h-col-7 h-stack'>
        <Window
          title='Danh sách bài'
          icon='list'
          actions={
            <span className='h-lcd-chip'>{pad2(tracks.length)} bài</span>
          }
        >
          {tracks.length === 0 ? (
            <div className='h-empty h-empty--sm'>
              <p>Playlist trống. Thêm bài bên dưới.</p>
            </div>
          ) : (
            <ol className='h-rows h-rows--tight'>
              {tracks.map((t, i) => (
                <li key={t.id} className='h-row h-row--line'>
                  <span className='h-row-num'>{pad2(i + 1)}</span>
                  <Thumb src={t.thumbnail} />
                  <span className='h-row-title h-row-title--grow'>
                    {trackTitle(t)}
                  </span>
                  <span className='h-row-tools'>
                    <button
                      type='button'
                      className='h-ctl h-ctl--sm'
                      disabled={i === 0}
                      onClick={() => pl.moveTrack(id, i, i - 1)}
                      aria-label={`Đưa ${trackTitle(t)} lên`}
                      title='Lên'
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      type='button'
                      className='h-ctl h-ctl--sm'
                      disabled={i === tracks.length - 1}
                      onClick={() => pl.moveTrack(id, i, i + 1)}
                      aria-label={`Đưa ${trackTitle(t)} xuống`}
                      title='Xuống'
                    >
                      <ArrowDown size={16} />
                    </button>
                    <button
                      type='button'
                      className='h-ctl h-ctl--sm h-ctl--danger'
                      onClick={() => pl.removeTrack(id, t.id)}
                      aria-label={`Bỏ ${trackTitle(t)} khỏi playlist`}
                      title='Bỏ khỏi playlist'
                    >
                      <X size={16} />
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Window>

        {addable.length > 0 && (
          <Window title='Thêm bài từ thư viện' icon='plus'>
            <label className='h-field'>
              <span className='h-label'>Chọn bài</span>
              <select
                className='h-select'
                value=''
                onChange={(e) =>
                  e.target.value && pl.addTrack(id, e.target.value)
                }
              >
                <option value=''>+ Thêm bài từ thư viện...</option>
                {addable.map((t) => (
                  <option key={t.id} value={t.id}>
                    {trackTitle(t)}
                  </option>
                ))}
              </select>
            </label>
          </Window>
        )}
      </div>
    </div>
  );
}
