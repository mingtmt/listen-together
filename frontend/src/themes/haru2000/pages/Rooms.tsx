import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DoorOpen, Hash, PlusCircle, RefreshCw } from 'lucide-react';
import { useRooms } from '@/core/hooks';
import { Boombox, CdPlayerGadget, HeartSticker } from '../components/Gadgets';
import { LoadingBar } from '../components/Meters';
import PageHero from '../components/PageHero';
import Window from '../components/Window';
import { pad2 } from '../lib';

export default function Rooms() {
  const rooms = useRooms();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  return (
    <div className='h-grid'>
      <PageHero
        className='h-col-12'
        title='Phòng nghe nhạc'
        icon='users'
        headline={
          <>
            Nghe cùng nhau,
            <br />
            vui <em>gấp đôi.</em>
          </>
        }
        sub='Tạo phòng, gửi mã cho bạn bè và cùng nghe một bài nhạc.'
        decor={<CdPlayerGadget className='h-hero-cdp' />}
      />

      <div className='h-col-5 h-stack'>
        <Window title='Tạo phòng mới' icon='plus' tone='pink'>
          <form
            className='h-stackform'
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) rooms.createRoom(name);
            }}
          >
            <label className='h-field'>
              <span className='h-label'>Tên phòng</span>
              <input
                className='h-input'
                placeholder='Tên phòng'
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            {rooms.createError && (
              <p className='h-error' role='alert'>
                {rooms.createError}
              </p>
            )}
            <button
              className='h-btn h-btn--lg'
              disabled={!name.trim() || rooms.isCreating}
            >
              <PlusCircle size={16} aria-hidden='true' />
              {rooms.isCreating ? 'Đang tạo...' : 'Tạo phòng'}
            </button>
          </form>
        </Window>

        <Window title='Vào bằng mã phòng' icon='lock'>
          <form
            className='h-stackform'
            onSubmit={(e) => {
              e.preventDefault();
              rooms.joinRoom(code);
            }}
          >
            <label className='h-field'>
              <span className='h-label'>
                <Hash size={13} aria-hidden='true' /> Mã phòng
              </span>
              <input
                className='h-input h-input--code'
                placeholder='Mã phòng'
                autoCapitalize='characters'
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
            <button className='h-btn h-btn--lg' disabled={!code.trim()}>
              <DoorOpen size={16} aria-hidden='true' /> Vào phòng
            </button>
          </form>
        </Window>
      </div>

      <div className='h-col-7'>
        <Window
          title='Phòng đang mở'
          icon='radio'
          actions={
            <button
              type='button'
              className='h-btn h-btn--ghost h-btn--sm'
              onClick={() => rooms.refetch()}
            >
              <RefreshCw size={13} aria-hidden='true' /> Làm mới
            </button>
          }
        >
          {rooms.isLoading ? (
            <LoadingBar label='Đang tải danh sách phòng...' />
          ) : rooms.isError ? (
            <div className='h-error' role='alert'>
              Không thể tải danh sách phòng. Thử bấm “Làm mới” nhé.
            </div>
          ) : rooms.rooms.length === 0 ? (
            <div className='h-empty'>
              <Boombox className='h-empty-boombox' />
              <p>Chưa có phòng nào. Hãy là người mở phòng đầu tiên!</p>
            </div>
          ) : (
            <ul className='h-rows'>
              {rooms.rooms.map((r, i) => {
                const now = r.playlist[r.currentIdx]?.title;
                return (
                  <li key={r.roomId}>
                    <Link to={`/room/${r.roomId}`} className='h-roomrow'>
                      <span className='h-roomrow-ico' data-tone={i % 3}>
                        <DoorOpen size={20} aria-hidden='true' />
                      </span>
                      <span className='h-roomrow-text'>
                        <span className='h-row-title'>
                          {r.name}
                          {rooms.isMine(r.roomId) && (
                            <span className='h-badge'>của bạn</span>
                          )}
                        </span>
                        <span className='h-lcd-chip h-lcd-chip--line'>
                          ♪ {now ?? 'Chưa có nhạc'}
                          {r.playlist.length > 0 &&
                            ` · ${pad2(r.playlist.length)} bài`}
                        </span>
                      </span>
                      <span className='h-code'>#{r.roomId}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Window>
        <HeartSticker
          className='h-rooms-sticker'
          lines={['Nghe', 'Cùng', 'Nhau']}
        />
      </div>
    </div>
  );
}
