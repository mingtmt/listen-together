import { Check } from 'lucide-react';
import { PLAYLIST_COLORS, PLAYLIST_EMOJIS } from '@/core/hooks';

/** Colour swatches + emoji buttons for a playlist cover. */
export default function CoverPicker({
  color,
  emoji,
  onColor,
  onEmoji,
}: {
  color?: string;
  emoji?: string;
  onColor: (c: string) => void;
  onEmoji: (e: string) => void;
}) {
  return (
    <div className='h-cover'>
      <div className='h-swatches' role='group' aria-label='Màu băng'>
        {PLAYLIST_COLORS.map((c) => (
          <button
            type='button'
            key={c}
            className='h-swatch'
            style={{ background: c }}
            aria-label={`Màu ${c}`}
            aria-pressed={color === c}
            onClick={() => onColor(c)}
          >
            {color === c && (
              <Check size={14} strokeWidth={3} aria-hidden='true' />
            )}
          </button>
        ))}
      </div>
      <div className='h-emojis' role='group' aria-label='Biểu tượng'>
        {PLAYLIST_EMOJIS.map((e) => (
          <button
            type='button'
            key={e}
            className='h-emoji'
            aria-label={`Biểu tượng ${e}`}
            aria-pressed={emoji === e}
            onClick={() => onEmoji(e)}
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}
