import { Star, X } from 'lucide-react';
import { usePlayerControls } from '@/core/hooks';
import { pad2 } from '../lib';
import { NoteGlyph } from './Gadgets';

/** Queue as a retro playlist window body. Rows play on click (owner only). */
export default function QueueList({
  removable = false,
  emptyText = 'Chưa có bài nào trong hàng chờ.',
  maxHeight,
}: {
  removable?: boolean;
  emptyText?: string;
  /** CSS max-height; list scrolls when exceeded. */
  maxHeight?: string;
}) {
  const p = usePlayerControls();

  if (p.queue.length === 0) {
    return (
      <div className='h-empty h-empty--sm'>
        <NoteGlyph className='h-empty-ico' double />
        <p>{emptyText}</p>
      </div>
    );
  }

  return (
    <ol className='h-queue' style={maxHeight ? { maxHeight } : undefined}>
      {p.queue.map((q, i) => {
        const active = i === p.currentIdx;
        return (
          <li
            key={`${q.id}-${i}`}
            className='h-queue-item'
            data-active={active}
          >
            <button
              type='button'
              className='h-queue-main'
              disabled={!p.canControl}
              onClick={() => p.playIndex(i)}
              aria-current={active ? 'true' : undefined}
              title={p.canControl ? `Phát: ${q.title}` : q.title}
            >
              <NoteGlyph className='h-queue-note' />
              <span className='h-queue-num'>{pad2(i + 1)}</span>
              <span className='h-queue-title'>{q.title}</span>
              {q.track?.favorite && (
                <Star
                  size={15}
                  fill='currentColor'
                  className='h-queue-star'
                  aria-label='Yêu thích'
                />
              )}
              {active && (
                <span className='h-queue-now' aria-hidden='true'>
                  ▶
                </span>
              )}
            </button>
            {removable && p.canControl && (
              <button
                type='button'
                className='h-ctl h-ctl--sm'
                onClick={() => p.removeIndex(i)}
                aria-label={`Xoá ${q.title} khỏi hàng chờ`}
                title='Xoá'
              >
                <X size={16} />
              </button>
            )}
          </li>
        );
      })}
    </ol>
  );
}
