import { Volume2 } from 'lucide-react';
import { usePlayerControls } from '@/core/hooks';
import { cx } from '../lib';
import { HeartSticker } from './Gadgets';
import Window from './Window';

/**
 * Autoplay is blocked: a cute "sound" dialog with a sticker and a big button.
 * `inline` sits in the page flow (Room), otherwise it floats as a notification.
 */
export function AudioUnlockPrompt({
  inline = false,
  className,
}: {
  inline?: boolean;
  className?: string;
}) {
  const { audioBlocked, unlockAudio } = usePlayerControls();
  if (!audioBlocked) return null;

  return (
    <Window
      title='Âm thanh.exe'
      icon='volume'
      tone='pink'
      className={cx('hn', 'hn--audio', inline && 'hn--inline', className)}
      bodyClassName='hn-body'
    >
      <HeartSticker lines={['Bật', 'âm', 'thanh']} className='hn-sticker' />
      <div className='hn-text'>
        <p className='hn-head'>Trình duyệt đang chặn âm thanh</p>
        <p className='h-muted'>Bấm một cái để nghe cùng mọi người nhé.</p>
        <button
          type='button'
          className='h-btn h-btn--lg hn-cta'
          onClick={() => void unlockAudio()}
        >
          <Volume2 size={18} aria-hidden='true' /> Bấm để bật âm thanh
        </button>
      </div>
    </Window>
  );
}

/** "This track can't be played" dialog; disappears when the player skips on. */
export function TrackErrorNotice({ className }: { className?: string }) {
  const { trackError, canControl } = usePlayerControls();
  if (!trackError) return null;

  return (
    <Window
      title='Lỗi phát nhạc'
      icon='alert'
      tone='pink'
      className={cx('hn', 'hn--error', className)}
      bodyClassName='hn-body hn-body--error'
    >
      <div role='alert' className='hn-err'>
        <span className='hn-err-ico' aria-hidden='true'>
          !
        </span>
        <div className='hn-text'>
          <p className='hn-head'>Bài này không phát được</p>
          <p className='h-muted'>{trackError}</p>
          <p className='hn-skip'>
            {canControl ? 'Đang chuyển bài…' : 'Đang chờ chủ phòng chuyển bài…'}
          </p>
          <div className='hn-bar' aria-hidden='true'>
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} style={{ animationDelay: `${i * 0.25}s` }} />
            ))}
          </div>
        </div>
      </div>
    </Window>
  );
}

/** Floating notification stack used by the Layout (every page). */
export function Notices({ hideAudio = false }: { hideAudio?: boolean }) {
  return (
    <div className='hn-stack'>
      {!hideAudio && <AudioUnlockPrompt />}
      <TrackErrorNotice />
    </div>
  );
}
