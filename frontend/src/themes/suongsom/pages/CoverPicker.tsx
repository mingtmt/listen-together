import { PLAYLIST_COLORS, PLAYLIST_EMOJIS } from '@/core/hooks';
import type { PlaylistCover } from '@/types';
import { cx } from '../parts/cx';

/** Colour swatches + emoji grid for a playlist cover. */
export default function CoverPicker({
  value,
  onChange,
}: {
  value: PlaylistCover;
  onChange: (c: PlaylistCover) => void;
}) {
  return (
    <div className='ss-cover-picker'>
      <span
        className='ss-cover ss-cover--lg'
        style={{ background: value.color }}
        aria-hidden
      >
        {value.emoji}
      </span>
      <div className='ss-cover-picker__opts'>
        <div className='ss-swatches' role='radiogroup' aria-label='Màu bìa'>
          {PLAYLIST_COLORS.map((c) => (
            <button
              key={c}
              type='button'
              role='radio'
              aria-checked={value.color === c}
              aria-label={`Màu ${c}`}
              className={cx('ss-swatch', value.color === c && 'is-on')}
              style={{ background: c }}
              onClick={() => onChange({ ...value, color: c })}
            />
          ))}
        </div>
        <div
          className='ss-emojis'
          role='radiogroup'
          aria-label='Biểu tượng bìa'
        >
          {PLAYLIST_EMOJIS.map((e) => (
            <button
              key={e}
              type='button'
              role='radio'
              aria-checked={value.emoji === e}
              className={cx('ss-emoji', value.emoji === e && 'is-on')}
              onClick={() => onChange({ ...value, emoji: e })}
            >
              {e}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
