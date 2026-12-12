import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { formatTime, usePlayerControls } from '@/core/hooks';
import { Cd } from './Gadgets';
import { SegBar } from './Meters';
import PlayerFull from './PlayerFull';
import Spectrum from './Spectrum';
import QueueList from './QueueList';
import { ListenerHint, Transport } from './Transport';
import Window from './Window';

/** Compact docked player (phones / tablets); expands into the full window. */
export default function PlayerMini() {
  const p = usePlayerControls();
  const [open, setOpen] = useState(false);
  const np = p.nowPlaying;
  if (!np) return null;

  return (
    <div className='h-minidock'>
      {open && (
        <div className='h-sheet'>
          <PlayerFull onClose={() => setOpen(false)} />
          <Window title='Playlist' icon='list' bodyClassName='h-queue-body'>
            <QueueList maxHeight='14rem' />
          </Window>
        </div>
      )}
      <Window
        title='HaruPlayer 2000'
        icon='heart'
        className='h-mini'
        bodyClassName='hm'
        actions={
          <>
            <Spectrum variant='mini' className='hm-spec' />
            <button
              type='button'
              className='hw-box hw-box--wide'
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-label={open ? 'Thu gọn trình phát' : 'Mở rộng trình phát'}
              title={open ? 'Thu gọn' : 'Mở rộng'}
            >
              {open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          </>
        }
      >
        <div className='hm-row'>
          <Cd cover={np.thumbnail} spinning={p.isPlaying} className='hm-cd' />
          <div className='hm-text'>
            <p className='hm-title'>{np.title}</p>
            <p className='hm-artist'>
              {np.artist || 'HaruPlayer'} · {formatTime(p.currentTime)}/
              {formatTime(p.duration)}
            </p>
          </div>
          <Transport compact />
        </div>
        <SegBar value={p.progress} segments={24} className='hm-seg' />
        {!p.canControl && <ListenerHint className='hm-hint' />}
      </Window>
    </div>
  );
}
