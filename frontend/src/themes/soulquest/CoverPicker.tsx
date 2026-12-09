import { PLAYLIST_COLORS, PLAYLIST_EMOJIS } from '@/core/hooks';

/** Pixel swatches for a playlist's colour + emblem. */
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
    <div className='sq-cover'>
      <div className='sq-cover__row' role='group' aria-label='Màu playlist'>
        {PLAYLIST_COLORS.map((c) => (
          <button
            type='button'
            key={c}
            aria-label={`Màu ${c}`}
            aria-pressed={color === c}
            onClick={() => onColor(c)}
            className='sq-swatch'
            style={{ background: c }}
          />
        ))}
      </div>
      <div className='sq-cover__row' role='group' aria-label='Biểu tượng playlist'>
        {PLAYLIST_EMOJIS.map((e) => (
          <button
            type='button'
            key={e}
            aria-label={`Biểu tượng ${e}`}
            aria-pressed={emoji === e}
            onClick={() => onEmoji(e)}
            className='sq-emblem'
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}
