import { useId, useState } from 'react';
import { MOOD_SUGGESTIONS } from '@/core/hooks';
import type { TrackMetadata } from '@/types';
import { btn, btnGhost, input } from './cls';
import { Field } from './ui';

interface Props {
  initial?: TrackMetadata;
  submitLabel: string;
  onSubmit: (metadata: TrackMetadata) => void | Promise<void>;
  onCancel?: () => void;
}

/** Character-sheet style form for a track's own metadata (add + edit). */
export default function TrackMetaForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: Props) {
  const listId = useId();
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
    <form onSubmit={submit} className='sq-form'>
      <Field label='Tên tuỳ chỉnh'>
        <input
          className={input}
          value={customTitle}
          onChange={(e) => setCustomTitle(e.target.value)}
        />
      </Field>
      <Field label='Nghệ sĩ'>
        <input
          className={input}
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
        />
      </Field>
      <Field label='Tags (cách nhau bằng dấu phẩy)'>
        <input
          className={input}
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
      </Field>
      <Field label='Tâm trạng'>
        <input
          className={input}
          list={listId}
          value={mood}
          onChange={(e) => setMood(e.target.value)}
        />
      </Field>
      <datalist id={listId}>
        {MOOD_SUGGESTIONS.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
      <Field label='Ghi chú (lời thoại của bài hát)' className='sm:col-span-2'>
        <textarea
          className={`${input} sq-textarea`}
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      <label className='sq-check'>
        <input
          type='checkbox'
          checked={favorite}
          onChange={(e) => setFavorite(e.target.checked)}
        />
        <span>Yêu thích</span>
      </label>
      <div className='sq-form__actions'>
        {onCancel && (
          <button type='button' className={btnGhost} onClick={onCancel}>
            Huỷ
          </button>
        )}
        <button type='submit' className={btn}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
