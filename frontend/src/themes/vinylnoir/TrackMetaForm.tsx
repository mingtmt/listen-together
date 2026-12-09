import { useState } from 'react';
import { Heart } from 'lucide-react';
import { MOOD_SUGGESTIONS } from '@/core/hooks';
import type { TrackMetadata } from '@/types';
import { Field } from './ui';

interface Props {
  initial?: TrackMetadata;
  submitLabel: string;
  onSubmit: (metadata: TrackMetadata) => void | Promise<void>;
  onCancel?: () => void;
  /** Unique suffix so several forms can coexist (datalist id). */
  idSuffix?: string;
}

/** Liner-note style metadata form (used when adding and editing a track). */
export default function TrackMetaForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  idSuffix = 'new',
}: Props) {
  const [customTitle, setCustomTitle] = useState(initial?.customTitle ?? '');
  const [artist, setArtist] = useState(initial?.artist ?? '');
  const [tags, setTags] = useState((initial?.tags ?? []).join(', '));
  const [mood, setMood] = useState(initial?.mood ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [favorite, setFavorite] = useState(initial?.favorite ?? false);
  const listId = `vn-moods-${idSuffix}`;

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
    <form onSubmit={submit} className='vn-form'>
      <Field label='Tên tuỳ chỉnh'>
        <input
          className='vn-input'
          placeholder='Để trống để giữ tên gốc'
          value={customTitle}
          onChange={(e) => setCustomTitle(e.target.value)}
        />
      </Field>
      <Field label='Nghệ sĩ'>
        <input
          className='vn-input'
          placeholder='Ai đang hát?'
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
        />
      </Field>
      <Field label='Tags'>
        <input
          className='vn-input'
          placeholder='jazz, đêm khuya, lofi'
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
      </Field>
      <Field label='Tâm trạng'>
        <input
          className='vn-input'
          list={listId}
          placeholder='Chill, Buồn, Lãng mạn...'
          value={mood}
          onChange={(e) => setMood(e.target.value)}
        />
        <datalist id={listId}>
          {MOOD_SUGGESTIONS.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      </Field>
      <Field label='Ghi chú' className='vn-form__wide'>
        <textarea
          className='vn-input'
          rows={2}
          placeholder='Vài dòng cho riêng bản thu này'
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      <div className='vn-form__wide vn-form__foot'>
        <label className='vn-check'>
          <input
            type='checkbox'
            checked={favorite}
            onChange={(e) => setFavorite(e.target.checked)}
          />
          <Heart
            size={14}
            strokeWidth={1.5}
            fill={favorite ? 'currentColor' : 'none'}
          />
          <span>Yêu thích</span>
        </label>
        <span className='vn-form__actions'>
          {onCancel && (
            <button
              type='button'
              className='vn-btn vn-btn--ghost'
              onClick={onCancel}
            >
              Huỷ
            </button>
          )}
          <button type='submit' className='vn-btn'>
            {submitLabel}
          </button>
        </span>
      </div>
    </form>
  );
}
