import { useState } from 'react';
import { MOOD_SUGGESTIONS } from '@/core/hooks';
import type { TrackMetadata } from '@/types';
import { btn, btnGhost, input } from './styles';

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
    <form onSubmit={submit} className='grid gap-2 sm:grid-cols-2'>
      <input
        className={input}
        placeholder='Tên tuỳ chỉnh'
        value={customTitle}
        onChange={(e) => setCustomTitle(e.target.value)}
      />
      <input
        className={input}
        placeholder='Nghệ sĩ'
        value={artist}
        onChange={(e) => setArtist(e.target.value)}
      />
      <input
        className={input}
        placeholder='Tags (cách nhau bằng dấu phẩy)'
        value={tags}
        onChange={(e) => setTags(e.target.value)}
      />
      <input
        className={input}
        list='mood-suggestions'
        placeholder='Tâm trạng'
        value={mood}
        onChange={(e) => setMood(e.target.value)}
      />
      <datalist id='mood-suggestions'>
        {MOOD_SUGGESTIONS.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
      <textarea
        className={`${input} sm:col-span-2`}
        placeholder='Ghi chú'
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <label className='flex items-center gap-2 text-sm'>
        <input
          type='checkbox'
          checked={favorite}
          onChange={(e) => setFavorite(e.target.checked)}
        />
        Yêu thích
      </label>
      <div className='flex justify-end gap-2'>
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
