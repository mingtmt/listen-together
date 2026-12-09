import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useRooms } from '@/core/hooks';
import { Erratum, Note, PageHead } from './ui';
import { pad2 } from './utils';

export default function Rooms() {
  const rooms = useRooms();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  return (
    <div className='vn-spread'>
      <PageHead
        no='03'
        kicker='Sessions'
        title={
          <>
            Phòng <em>nghe</em>
          </>
        }
        aside={
          <dl className='vn-stats'>
            <div>
              <dt>Đang mở</dt>
              <dd>{pad2(rooms.rooms.length)}</dd>
            </div>
          </dl>
        }
      />

      <div className='vn-doors'>
        <form
          className='vn-paper vn-door'
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) rooms.createRoom(name);
          }}
        >
          <p className='vn-kicker'>Mở cửa · Host a session</p>
          <h2 className='vn-h3'>
            Tạo <em>phòng mới</em>
          </h2>
          <label className='vn-field'>
            <span className='vn-label'>Tên phòng</span>
            <input
              className='vn-input'
              placeholder='Ví dụ: Jazz thứ Sáu'
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {rooms.createError && <Erratum>{rooms.createError}</Erratum>}
          <button
            className='vn-btn'
            disabled={!name.trim() || rooms.isCreating}
          >
            {rooms.isCreating ? 'Đang tạo...' : 'Tạo phòng'}
          </button>
        </form>

        <form
          className='vn-door vn-door--dark'
          onSubmit={(e) => {
            e.preventDefault();
            rooms.joinRoom(code);
          }}
        >
          <p className='vn-kicker'>Có vé rồi · Guest list</p>
          <h2 className='vn-h3'>
            Vào bằng <em>mã phòng</em>
          </h2>
          <label className='vn-field'>
            <span className='vn-label'>Mã phòng</span>
            <input
              className='vn-input vn-input--code'
              placeholder='ABC123'
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          <button className='vn-btn vn-btn--ghost' disabled={!code.trim()}>
            Vào phòng
          </button>
        </form>
      </div>

      <section aria-labelledby='vn-gigs-h' className='vn-gigs'>
        <div className='vn-gigs__head'>
          <h2 id='vn-gigs-h' className='vn-side'>
            <span>Lịch diễn · Tonight</span>
            <i aria-hidden />
          </h2>
          <button className='vn-link' onClick={() => rooms.refetch()}>
            Làm mới
          </button>
        </div>
        {rooms.isLoading ? (
          <Note>Đang tải danh sách phòng...</Note>
        ) : rooms.isError ? (
          <Erratum>Không thể tải danh sách phòng.</Erratum>
        ) : rooms.rooms.length === 0 ? (
          <Note>Tối nay chưa có phòng nào mở cửa. Hãy là người đầu tiên.</Note>
        ) : (
          <ul className='vn-gigs__list'>
            {rooms.rooms.map((r, i) => (
              <li key={r.roomId}>
                <Link to={`/room/${r.roomId}`} className='vn-gig'>
                  <span className='vn-gig__no' aria-hidden>
                    {pad2(i + 1)}
                  </span>
                  <span className='vn-gig__body'>
                    <span className='vn-gig__name'>
                      {r.name}
                      {rooms.isMine(r.roomId) && (
                        <b className='vn-stamp'>của bạn</b>
                      )}
                    </span>
                    <span className='vn-gig__now'>
                      {r.playlist[r.currentIdx]?.title ?? 'Chưa có nhạc'}
                    </span>
                  </span>
                  <span className='vn-gig__code'>#{r.roomId}</span>
                  <ArrowUpRight
                    className='vn-gig__arrow'
                    size={22}
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
