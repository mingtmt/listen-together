import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRooms } from '@/core/hooks';
import { Dialogue, Loading, Say } from './Dialogue';
import { Sprite } from './Pixel';
import { Badge, Field, Heading } from './ui';
import { btn, btnGhostSm, input } from './cls';

export default function Rooms() {
  const rooms = useRooms();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  return (
    <div className='sq-stack'>
      <Heading tag='PARTY · TỔ ĐỘI' title='Phòng' icon='heart'>
        <span className='sq-count'>{rooms.rooms.length} phòng mở</span>
      </Heading>

      <Dialogue
        heart
        text='Lập một tổ đội mới, hoặc nhập mã để gia nhập tổ đội của bạn bè.'
      />

      <div className='sq-two'>
        <form
          className='sq-box sq-box--hi sq-panel'
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) rooms.createRoom(name);
          }}
        >
          <p className='sq-eyebrow'>NEW PARTY</p>
          <h2 className='sq-h2'>Tạo phòng mới</h2>
          <Field label='Tên phòng'>
            <input
              className={input}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          {rooms.createError && (
            <Say tone='bad' alert>
              {rooms.createError}
            </Say>
          )}
          <div className='sq-form__actions'>
            <button className={btn} disabled={!name.trim() || rooms.isCreating}>
              {rooms.isCreating ? 'Đang tạo...' : 'Tạo phòng'}
            </button>
          </div>
        </form>

        <form
          className='sq-box sq-box--hi sq-panel'
          onSubmit={(e) => {
            e.preventDefault();
            rooms.joinRoom(code);
          }}
        >
          <p className='sq-eyebrow'>JOIN PARTY</p>
          <h2 className='sq-h2'>Vào bằng mã phòng</h2>
          <Field label='Mã phòng'>
            <input
              className={`${input} sq-input--code`}
              value={code}
              autoCapitalize='characters'
              spellCheck={false}
              onChange={(e) => setCode(e.target.value)}
            />
          </Field>
          <div className='sq-form__actions'>
            <button className={btn} disabled={!code.trim()}>
              Vào phòng
            </button>
          </div>
        </form>
      </div>

      <div className='sq-row'>
        <h2 className='sq-h2'>Phòng đang mở</h2>
        <button type='button' className={btnGhostSm} onClick={() => rooms.refetch()}>
          Làm mới
        </button>
      </div>

      {rooms.isLoading ? (
        <Loading>Đang tìm các tổ đội...</Loading>
      ) : rooms.isError ? (
        <Say tone='bad' alert>
          Không thể tải danh sách phòng.
        </Say>
      ) : rooms.rooms.length === 0 ? (
        <Say tone='dim'>Chưa có phòng nào.</Say>
      ) : (
        <ul className='sq-rooms'>
          {rooms.rooms.map((r) => (
            <li key={r.roomId}>
              <Link to={`/room/${r.roomId}`} className='sq-box sq-roomrow'>
                <Sprite name='heart' px={4} className='sq-heart-color shrink-0' />
                <span className='min-w-0 flex-1'>
                  <span className='sq-roomrow__name'>
                    {r.name}
                    {rooms.isMine(r.roomId) && (
                      <>
                        {' '}
                        <Badge tone='gold'>của bạn</Badge>
                      </>
                    )}
                  </span>
                  <span className='sq-stats'>
                    ♪ {r.playlist[r.currentIdx]?.title ?? 'Chưa có nhạc'}
                  </span>
                </span>
                <span className='sq-code'>#{r.roomId}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
