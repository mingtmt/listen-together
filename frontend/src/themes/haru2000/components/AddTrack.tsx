import { useState } from 'react';
import { Link2 } from 'lucide-react';
import { useLibrary } from '@/core/hooks';
import { errorMessage } from '@/services/errors';
import type { TrackPreview } from '@/types';
import { Cd } from './Gadgets';
import TrackMetaForm from './TrackMetaForm';
import Window from './Window';

/** "Add link" window: paste URL -> preview card -> metadata form -> save. */
export default function AddTrack() {
  const lib = useLibrary();
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<TrackPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPreview = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPreview(null);
    try {
      setPreview(await lib.previewUrl(url));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Window title='Thêm link mới' icon='plus' tone='pink'>
      <form onSubmit={fetchPreview} className='h-addrow'>
        <label className='h-field'>
          <span className='h-label'>
            <Link2 size={13} aria-hidden='true' /> Link YouTube
          </span>
          <input
            className='h-input'
            placeholder='Dán link YouTube...'
            value={url}
            inputMode='url'
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        <button className='h-btn' disabled={loading || !url.trim()}>
          {loading ? 'Đang tải...' : 'Xem trước'}
        </button>
      </form>
      {error && (
        <p className='h-error' role='alert'>
          {error}
        </p>
      )}
      {preview && (
        <div className='h-preview'>
          <div className='h-preview-card'>
            <span className='h-preview-img'>
              <img src={preview.thumbnail} alt='' />
              <Cd className='h-preview-cd' size={46} />
            </span>
            <div className='h-preview-text'>
              <p className='h-row-title'>{preview.title}</p>
              <p className='h-row-sub'>{preview.author}</p>
            </div>
          </div>
          {preview.duplicate ? (
            <p className='h-error' role='alert'>
              Bài này đã có trong thư viện.
            </p>
          ) : (
            <TrackMetaForm
              submitLabel='Lưu vào thư viện'
              onSubmit={async (metadata) => {
                try {
                  await lib.saveTrack(preview, metadata);
                  setPreview(null);
                  setUrl('');
                } catch (err) {
                  setError(errorMessage(err));
                }
              }}
            />
          )}
        </div>
      )}
    </Window>
  );
}
