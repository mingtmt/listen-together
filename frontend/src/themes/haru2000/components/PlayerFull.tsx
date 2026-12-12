import { Headphones, Play } from 'lucide-react';
import { formatTime, usePlayerControls } from '@/core/hooks';
import { cx, pad2 } from '../lib';
import { Cd } from './Gadgets';
import { SegBar } from './Meters';
import Spectrum from './Spectrum';
import { ListenerHint, SeekBar, Transport, VolumeBar } from './Transport';
import Window from './Window';

/** The big "HaruPlayer 2000" window: jewel-case CD, LCD, segmented bar, controls. */
export default function PlayerFull({
  className,
  onClose,
}: {
  className?: string;
  onClose?: () => void;
}) {
  const p = usePlayerControls();
  const np = p.nowPlaying;
  const segments = 10;
  const done = Math.round((p.progress / 100) * segments);
  const pos = np
    ? `${pad2(p.currentIdx + 1)}/${pad2(p.queue.length)}`
    : '--/--';

  return (
    <Window
      title='HaruPlayer 2000'
      icon='heart'
      className={cx('hp-window', className)}
      onClose={onClose}
    >
      <div className='hp'>
        <div className='hp-top'>
          <div className='hp-case'>
            <Cd
              cover={np?.thumbnail}
              spinning={p.isPlaying}
              className='hp-cd'
            />
            <span className='hp-tag'>{np ? 'Haru ♥ mix' : 'Haru ♥'}</span>
          </div>
          <div className='hp-info'>
            <p className='hp-kicker'>
              <Headphones size={15} aria-hidden='true' />
              {p.isPlaying ? 'Đang phát' : np ? 'Tạm dừng' : 'Đang chờ'}
            </p>
            <h3 className='h-headline hp-title' title={np?.title}>
              {np ? np.title : 'Chưa có bài nào'}
            </h3>
            <p className='hp-artist'>
              {np
                ? np.artist || 'Không rõ nghệ sĩ'
                : 'Dán link YouTube trong Thư viện để bắt đầu nhé.'}
            </p>
          </div>
        </div>

        <div className='hp-prog'>
          <span className='hp-prog-ico' aria-hidden='true'>
            <Play size={14} fill='currentColor' />
          </span>
          <div className='hp-prog-main'>
            <p>
              <b>
                {pad2(done)}/{segments}
              </b>{' '}
              đã phát
            </p>
            <SegBar value={p.progress} segments={segments} />
          </div>
        </div>

        <div className='hp-spectrum'>
          <Spectrum variant='player' />
        </div>

        <div className='h-lcd hp-lcd' aria-label='Màn hình trình phát'>
          <span className='h-lcd-dim'>NOW PLAYING</span>
          <span className='h-lcd-line'>{np?.artist || 'HaruPlayer 2000'}</span>
          <span className='h-lcd-line'>
            Bài {pos} · {formatTime(p.currentTime)}/{formatTime(p.duration)}
          </span>
          <span className='h-lcd-pink'>
            {p.isPlaying ? '▶ Đang phát' : '❚❚ Tạm dừng'}
            {p.isInRoom ? ' · Phòng' : ''}
          </span>
        </div>

        <div className='h-transport'>
          <Transport />
          <SeekBar />
        </div>
        <VolumeBar />
        {!p.canControl && <ListenerHint />}
      </div>
    </Window>
  );
}
