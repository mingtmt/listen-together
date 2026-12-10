import { useId, useState } from 'react';
import { Heart } from 'lucide-react';
import { MOOD_SUGGESTIONS } from '@/core/hooks';
import type { TrackMetadata } from '@/types';
import { Btn } from '../parts/ui';
import { cx } from '../parts/cx';

interface Props {
  initial?: TrackMetadata;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (metadata: TrackMetadata) => void | Promise<void>;
  onCancel?: () => void;
}

/** Boxed-list form for the user's own metadata (add + edit). */
export default function TrackForm({
  initial,
  submitLabel,
  busy,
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
    <form onSubmit={submit} className='ss-form'>
      <div className='ss-boxed'>
        <label className='ss-boxed__row'>
          <span>Tên hiển thị</span>
          <input
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder='Giữ tên gốc'
            maxLength={300}
          />
        </label>
        <label className='ss-boxed__row'>
          <span>Nghệ sĩ</span>
          <input
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            placeholder='Tên kênh YouTube'
            maxLength={200}
          />
        </label>
        <label className='ss-boxed__row'>
          <span>Tags</span>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder='lofi, mưa, đêm'
          />
        </label>
        <label className='ss-boxed__row'>
          <span>Tâm trạng</span>
          <input
            list={`${uid}-moods`}
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            placeholder='Chọn hoặc gõ'
            maxLength={60}
          />
          <datalist id={`${uid}-moods`}>
            {MOOD_SUGGESTIONS.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </label>
        <label className='ss-boxed__row ss-boxed__row--area'>
          <span>Ghi chú</span>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder='Nghe lúc nào, nhớ ai…'
            maxLength={2000}
          />
        </label>
        <button
          type='button'
          className={cx('ss-boxed__row ss-boxed__switch', favorite && 'is-on')}
          role='switch'
          aria-checked={favorite}
          onClick={() => setFavorite((f) => !f)}
        >
          <span>
            <Heart size={15} aria-hidden /> Yêu thích
          </span>
          <span className='ss-switch' aria-hidden />
        </button>
      </div>
      <div className='ss-form__actions'>
        {onCancel && <Btn onClick={onCancel}>Huỷ</Btn>}
        <Btn type='submit' variant='accent' disabled={busy}>
          {busy ? 'Đang lưu…' : submitLabel}
        </Btn>
      </div>
    </form>
  );
}
