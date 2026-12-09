import { useId, useState } from 'react';
import { Star } from 'lucide-react';
import { MOOD_SUGGESTIONS } from '@/core/hooks';
import type { TrackMetadata } from '@/types';

interface Props {
  initial?: TrackMetadata;
  submitLabel: string;
  onSubmit: (metadata: TrackMetadata) => void | Promise<void>;
  onCancel?: () => void;
}

/** Edit form for a track's own metadata (used when adding and editing). */
export default function TrackMetaForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: Props) {
  const uid = useId();
  const [customTitle, setCustomTitle] = useState(initial?.customTitle ?? '');
  const [artist, setArtist] = useState(initial?.artist ?? '');
  const [tags, setTags] = useState((initial?.tags ?? []).join(', '));
  const [mood, setMood] = useState(initial?.mood ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [favorite, setFavorite] = useState(initial?.favorite ?? false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSubmit({
      customTitle: customTitle.trim() || undefined,
      artist: artist.trim() || undefined,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      mood: mood.trim() || undefined,
      note: note.trim() || undefined,
      favorite,
    });
  };

  return (
    <form onSubmit={submit} className='h-metaform'>
      <label className='h-field'>
        <span className='h-label'>Tên tuỳ chỉnh</span>
        <input
          className='h-input'
          placeholder='Tên tuỳ chỉnh'
          value={customTitle}
          onChange={(e) => setCustomTitle(e.target.value)}
        />
      </label>
      <label className='h-field'>
        <span className='h-label'>Nghệ sĩ</span>
        <input
          className='h-input'
          placeholder='Nghệ sĩ'
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
        />
      </label>
      <label className='h-field'>
        <span className='h-label'>Tags</span>
        <input
          className='h-input'
          placeholder='Tags (cách nhau bằng dấu phẩy)'
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
      </label>
      <div className='h-field'>
        <label className='h-label' htmlFor={`${uid}-mood`}>
          Tâm trạng
        </label>
        <input
          id={`${uid}-mood`}
          className='h-input'
          placeholder='Tâm trạng'
          value={mood}
          onChange={(e) => setMood(e.target.value)}
        />
        <div className='h-chips' role='group' aria-label='Gợi ý tâm trạng'>
          {MOOD_SUGGESTIONS.map((m) => (
            <button
              type='button'
              key={m}
              className='h-chip h-chip--btn'
              aria-pressed={mood === m}
              onClick={() => setMood(mood === m ? '' : m)}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
      <label className='h-field h-field--wide'>
        <span className='h-label'>Ghi chú</span>
        <textarea
          className='h-input'
          placeholder='Ghi chú'
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <div className='h-field--wide h-metaform-foot'>
        <label className='h-fav'>
          <input
            type='checkbox'
            checked={favorite}
            onChange={(e) => setFavorite(e.target.checked)}
          />
          <span className='h-fav-box'>
            <Star
              size={16}
              fill={favorite ? 'currentColor' : 'none'}
              aria-hidden='true'
            />
            Yêu thích
          </span>
        </label>
        <div className='h-actions'>
          {onCancel && (
            <button
              type='button'
              className='h-btn h-btn--ghost'
              onClick={onCancel}
            >
              Huỷ
            </button>
          )}
          <button type='submit' className='h-btn'>
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
