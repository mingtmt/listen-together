import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DoorOpen,
  Hash,
  Plus,
  RefreshCw,
  Radio,
  UsersRound,
} from 'lucide-react';
import { useRooms } from '@/core/hooks';
import { Btn, Empty, Spinner, Window } from '../parts/ui';
import { cx } from '../parts/cx';

export default function Rooms() {
  const rooms = useRooms();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  return (
    <Window
      title='Phòng nghe chung'
      subtitle={
        rooms.isLoading ? 'Đang tải…' : `${rooms.rooms.length} phòng đang mở`
      }
      end={
        <Btn
          icon
          variant='ghost'
          title='Làm mới'
          onClick={() => rooms.refetch()}
        >
          <RefreshCw size={16} />
        </Btn>
      }
    >
      <div className='ss-room-actions'>
        <form
          className='ss-card ss-card--inset'
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) rooms.createRoom(name);
          }}
        >
          <p className='ss-section-label'>
            <Plus size={14} aria-hidden /> Tạo phòng mới
          </p>
          <p className='ss-muted ss-small'>
            Bạn là chủ phòng và điều khiển nhạc cho mọi người.
          </p>
          <div className='ss-urlbar'>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='Tên phòng, ví dụ Cà phê sáng'
              maxLength={80}
              aria-label='Tên phòng'
            />
            <Btn
              type='submit'
              variant='accent'
              disabled={!name.trim() || rooms.isCreating}
            >
              {rooms.isCreating ? 'Đang tạo…' : 'Tạo'}
            </Btn>
          </div>
          {rooms.createError && <p className='ss-alert'>{rooms.createError}</p>}
        </form>
        <form
          className='ss-card ss-card--inset'
          onSubmit={(e) => {
            e.preventDefault();
            rooms.joinRoom(code);
          }}
        >
          <p className='ss-section-label'>
            <DoorOpen size={14} aria-hidden /> Vào bằng mã
          </p>
          <p className='ss-muted ss-small'>
            Nhập mã 6 ký tự bạn bè gửi cho bạn.
          </p>
          <div className='ss-urlbar'>
            <Hash size={15} aria-hidden />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder='A1B2C3'
              maxLength={12}
              className='ss-mono'
              aria-label='Mã phòng'
            />
            <Btn type='submit' variant='accent' disabled={!code.trim()}>
              Vào
            </Btn>
          </div>
        </form>
      </div>

      <p className='ss-section-label ss-section-label--spaced'>
        <Radio size={14} aria-hidden /> Đang mở
      </p>
      {rooms.isLoading ? (
        <Spinner label='Đang tải danh sách phòng…' />
      ) : rooms.isError ? (
        <p className='ss-alert'>
          Không tải được danh sách phòng. Máy chủ có đang chạy không?
        </p>
      ) : rooms.rooms.length === 0 ? (
        <Empty
          icon={<UsersRound size={34} />}
          title='Chưa có phòng nào'
          text='Tạo phòng đầu tiên rồi gửi mã cho bạn bè.'
        />
      ) : (
        <ul className='ss-rooms'>
          {rooms.rooms.map((r) => {
            const now = r.playlist[r.currentIdx];
            const mine = rooms.isMine(r.roomId);
            return (
              <li key={r.roomId}>
                <Link
                  to={`/room/${r.roomId}`}
                  className={cx('ss-roomcard', mine && 'is-mine')}
                >
                  <span
                    className={cx('ss-roomcard__live', r.isPlaying && 'is-on')}
                    aria-hidden
                  >
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className='ss-roomcard__body'>
                    <span className='ss-roomcard__name'>
                      {r.name}
                      {mine && <span className='ss-badge'>của bạn</span>}
                    </span>
                    <span className='ss-roomcard__now'>
                      {now
                        ? `${r.isPlaying ? 'Đang phát' : 'Tạm dừng'}: ${now.title}`
                        : 'Chưa có nhạc'}
                    </span>
                    <span className='ss-roomcard__meta'>
                      {r.ownerName ? `Chủ phòng ${r.ownerName}` : 'Chưa có chủ'}{' '}
                      · {r.playlist.length} bài
                    </span>
                  </span>
                  <span className='ss-roomcard__code ss-mono'>#{r.roomId}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Window>
  );
}
