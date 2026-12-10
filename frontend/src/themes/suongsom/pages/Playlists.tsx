import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Disc3, Plus } from 'lucide-react';
import { PLAYLIST_COLORS, PLAYLIST_EMOJIS, usePlaylists } from '@/core/hooks';
import type { PlaylistCover } from '@/types';
import { Btn, Dialog, Empty, Spinner, Window } from '../parts/ui';
import CoverPicker from './CoverPicker';

function CreateDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { create } = usePlaylists();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [cover, setCover] = useState<PlaylistCover>({
    color: PLAYLIST_COLORS[0],
    emoji: PLAYLIST_EMOJIS[0],
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await create({ name, description, cover });
      setName('');
      setDescription('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} title='Playlist mới' onClose={onClose}>
      <form className='ss-form' onSubmit={submit}>
        <CoverPicker value={cover} onChange={setCover} />
        <div className='ss-boxed'>
          <label className='ss-boxed__row'>
            <span>Tên</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='Chiều mưa Đà Lạt'
              maxLength={120}
              required
            />
          </label>
          <label className='ss-boxed__row'>
            <span>Mô tả</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder='Tuỳ chọn'
              maxLength={1000}
            />
          </label>
        </div>
        <div className='ss-form__actions'>
          <Btn onClick={onClose}>Huỷ</Btn>
          <Btn type='submit' variant='accent' disabled={!name.trim() || busy}>
            {busy ? 'Đang tạo…' : 'Tạo playlist'}
          </Btn>
        </div>
      </form>
    </Dialog>
  );
}

export default function Playlists() {
  const { playlists, isLoading, tracksOf } = usePlaylists();
  const [creating, setCreating] = useState(false);

  return (
    <>
      <Window
        title='Playlist'
        subtitle={`${playlists.length} playlist`}
        start={
          <Btn variant='accent' onClick={() => setCreating(true)}>
            <Plus size={16} /> <span className='ss-hide-sm'>Playlist mới</span>
          </Btn>
        }
      >
        {isLoading ? (
          <Spinner />
        ) : playlists.length === 0 ? (
          <Empty
            icon={<Disc3 size={34} />}
            title='Chưa có playlist nào'
            text='Gom các bài trong thư viện thành từng tuyển tập.'
          >
            <Btn variant='accent' onClick={() => setCreating(true)}>
              <Plus size={16} /> Tạo playlist
            </Btn>
          </Empty>
        ) : (
          <ul className='ss-folders'>
            {playlists.map((p) => {
              const thumbs = tracksOf(p.id).slice(0, 3);
              return (
                <li key={p.id}>
                  <Link to={`/playlists/${p.id}`} className='ss-folder'>
                    <span
                      className='ss-folder__cover'
                      style={{ background: p.cover?.color ?? '#7086c8' }}
                    >
                      <span className='ss-folder__stack' aria-hidden>
                        {thumbs.map((t) => (
                          <img
                            key={t.id}
                            src={t.thumbnail}
                            alt=''
                            loading='lazy'
                          />
                        ))}
                      </span>
                      <span className='ss-folder__emoji' aria-hidden>
                        {p.cover?.emoji ?? '🎵'}
                      </span>
                    </span>
                    <span className='ss-folder__name'>{p.name}</span>
                    <span className='ss-folder__sub'>
                      {p.trackIds.length} bài
                      {p.description ? ` · ${p.description}` : ''}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Window>
      <CreateDialog open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
