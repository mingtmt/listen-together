import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRooms } from '@/core/hooks';
import { btn, btnGhost, card, errorBox, input, pageTitle } from './styles';

export default function Rooms() {
  const rooms = useRooms();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  return (
    <div>
      <h1 className={pageTitle}>Phòng</h1>

      <div className='mb-6 grid gap-4 sm:grid-cols-2'>
        <form
          className={`${card} flex flex-col gap-2`}
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) rooms.createRoom(name);
          }}
        >
          <h2 className='font-semibold'>Tạo phòng mới</h2>
          <input
            className={input}
            placeholder='Tên phòng'
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {rooms.createError && <p className={errorBox}>{rooms.createError}</p>}
          <button className={btn} disabled={!name.trim() || rooms.isCreating}>
            {rooms.isCreating ? 'Đang tạo...' : 'Tạo phòng'}
          </button>
        </form>

        <form
          className={`${card} flex flex-col gap-2`}
          onSubmit={(e) => {
            e.preventDefault();
            rooms.joinRoom(code);
          }}
        >
          <h2 className='font-semibold'>Vào bằng mã phòng</h2>
          <input
            className={`${input} font-mono uppercase`}
            placeholder='Mã phòng'
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button className={btn} disabled={!code.trim()}>
            Vào phòng
          </button>
        </form>
      </div>

      <div className='mb-2 flex items-center justify-between'>
        <h2 className='font-semibold'>Phòng đang mở</h2>
        <button className={btnGhost} onClick={() => rooms.refetch()}>
          Làm mới
        </button>
      </div>
      {rooms.isLoading ? (
        <p className='text-slate-500'>Đang tải danh sách phòng...</p>
      ) : rooms.isError ? (
        <p className={errorBox}>Không thể tải danh sách phòng.</p>
      ) : rooms.rooms.length === 0 ? (
        <p className='text-slate-500'>Chưa có phòng nào.</p>
      ) : (
        <ul className='flex flex-col gap-2'>
          {rooms.rooms.map((r) => (
            <li key={r.roomId}>
              <Link
                to={`/room/${r.roomId}`}
                className={`${card} flex items-center gap-3 hover:border-indigo-400`}
              >
                <div className='min-w-0 flex-1'>
                  <p className='truncate font-medium'>
                    {r.name}
                    {rooms.isMine(r.roomId) && (
                      <span className='ml-2 rounded bg-indigo-100 px-1.5 py-0.5 text-xs text-indigo-700'>
                        của bạn
                      </span>
                    )}
                  </p>
                  <p className='truncate text-sm text-slate-500'>
                    {r.playlist[r.currentIdx]?.title ?? 'Chưa có nhạc'}
                  </p>
                </div>
                <span className='font-mono text-sm text-slate-500'>
                  #{r.roomId}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
