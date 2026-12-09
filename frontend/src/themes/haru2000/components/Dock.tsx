import { Infinity as InfinityIcon } from 'lucide-react';
import { usePlayerControls } from '@/core/hooks';
import PlayerFull from './PlayerFull';
import QueueList from './QueueList';
import Window from './Window';
import { Boombox } from './Gadgets';

const LOOP_LABEL = { none: 'TẮT', all: 'TẤT CẢ', one: 'MỘT BÀI' } as const;

function RepeatWindow() {
  const p = usePlayerControls();
  return (
    <Window title='Repeat mode' icon='music' bodyClassName='h-repeat'>
      <button
        type='button'
        className='h-repeat-btn'
        data-on={p.loopMode !== 'none'}
        disabled={!p.canControl}
        onClick={p.toggleLoop}
        aria-label={`Chế độ lặp: ${LOOP_LABEL[p.loopMode]}. Bấm để đổi`}
      >
        <b>{p.loopMode === 'none' ? 'OFF' : 'ON'}</b>
        <InfinityIcon size={34} aria-hidden='true' />
        <small>{LOOP_LABEL[p.loopMode]}</small>
      </button>
    </Window>
  );
}

/** Right-hand column on wide screens: persistent player + queue. */
export default function Dock() {
  return (
    <aside className='h-dock' aria-label='Trình phát nhạc'>
      <PlayerFull />
      <Window title='Playlist' icon='list' bodyClassName='h-queue-body'>
        <QueueList maxHeight='16rem' />
      </Window>
      <div className='h-dock-row'>
        <RepeatWindow />
        <Boombox className='h-dock-boombox' />
      </div>
    </aside>
  );
}
