import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import EqConsole from './EqConsole';

/** Slide-over "Console" for the Room page (full screen on phones). */
export default function ConsoleDrawer({
  open,
  onClose,
  openerRef,
}: {
  open: boolean;
  onClose: () => void;
  openerRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = openerRef.current;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus();
    };
  }, [open, onClose, openerRef]);

  return (
    <div className={`vn-drawer ${open ? 'is-open' : ''}`} inert={!open}>
      <button
        type='button'
        className='vn-drawer__scrim'
        tabIndex={-1}
        aria-label='Đóng console'
        onClick={onClose}
      />
      <aside
        className='vn-drawer__panel'
        role='dialog'
        aria-modal='true'
        aria-label='Console âm thanh'
        aria-hidden={!open}
      >
        <div className='vn-drawer__top'>
          <p className='vn-kicker'>Console · Studio rack</p>
          <button
            ref={closeRef}
            type='button'
            className='vn-glyph'
            onClick={onClose}
            aria-label='Đóng console'
            title='Đóng'
          >
            <X size={22} strokeWidth={1.5} />
          </button>
        </div>
        <div className='vn-drawer__scroll'>
          <EqConsole />
        </div>
      </aside>
    </div>
  );
}
