import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';
import { cx } from './cx';

/* ------------------------------------------------------------ buttons */

type BtnVariant = 'flat' | 'accent' | 'ghost' | 'danger';

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  /** Round icon-only button; pass a `title` for its accessible name. */
  icon?: boolean;
}

export function Btn({
  variant = 'flat',
  icon = false,
  className,
  type = 'button',
  ...rest
}: BtnProps) {
  return (
    <button
      type={type}
      className={cx(
        'ss-btn',
        `ss-btn--${variant}`,
        icon && 'ss-btn--icon',
        className
      )}
      aria-label={icon ? rest.title : undefined}
      {...rest}
    />
  );
}

/* ------------------------------------------------------------- window */

interface WindowProps {
  title: ReactNode;
  /** Small text under the title in the header bar. */
  subtitle?: ReactNode;
  /** Buttons at the start (left) of the header bar. */
  start?: ReactNode;
  /** Buttons at the end (right) of the header bar. */
  end?: ReactNode;
  /** Optional sidebar (shown beside the content from tablet width up). */
  sidebar?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** A libadwaita-style window: header bar + optional sidebar + scrollable content. */
export function Window({
  title,
  subtitle,
  start,
  end,
  sidebar,
  children,
  className,
}: WindowProps) {
  return (
    <section className={cx('ss-window', className)}>
      <header className='ss-headerbar'>
        <div className='ss-headerbar__side'>{start}</div>
        <div className='ss-headerbar__title'>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className='ss-headerbar__side ss-headerbar__side--end'>{end}</div>
      </header>
      <div className={cx('ss-window__body', sidebar ? 'has-sidebar' : '')}>
        {sidebar && <aside className='ss-window__sidebar'>{sidebar}</aside>}
        <div className='ss-window__content'>{children}</div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------ quick toggles */

interface ToggleProps {
  icon: ReactNode;
  label: string;
  sub?: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/** GNOME quick-settings pill. */
export function QuickToggle({
  icon,
  label,
  sub,
  active,
  disabled,
  onClick,
}: ToggleProps) {
  return (
    <button
      type='button'
      className={cx('ss-qt', active && 'is-on')}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      <span className='ss-qt__icon'>{icon}</span>
      <span className='ss-qt__text'>
        <span className='ss-qt__label'>{label}</span>
        {sub && <span className='ss-qt__sub'>{sub}</span>}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------- slider */

interface SliderProps {
  value: number;
  max?: number;
  step?: number;
  label: string;
  disabled?: boolean;
  onChange: (v: number) => void;
  className?: string;
}

/** Range input with a filled track (value 0..max). */
export function Slider({
  value,
  max = 100,
  step = 1,
  label,
  disabled,
  onChange,
  className,
}: SliderProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <input
      type='range'
      className={cx('ss-slider', className)}
      min={0}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      aria-label={label}
      style={{ '--ss-fill': `${pct}%` } as CSSProperties}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}

/* --------------------------------------------------------------- ring */

interface RingProps {
  /** 0..100 */
  value: number;
  label: string;
  sub?: string;
  size?: number;
}

/** Circular gauge like the desktop's RAM / CPU widgets. */
export function Ring({ value, label, sub, size = 76 }: RingProps) {
  const r = 32;
  const c = 2 * Math.PI * r;
  const v = Math.min(100, Math.max(0, value));
  return (
    <div className='ss-ring' style={{ width: size, height: size }}>
      <svg viewBox='0 0 80 80' aria-hidden>
        <circle className='ss-ring__track' cx='40' cy='40' r={r} />
        <circle
          className='ss-ring__value'
          cx='40'
          cy='40'
          r={r}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
        />
      </svg>
      <span className='ss-ring__text'>
        <b>{label}</b>
        {sub && <small>{sub}</small>}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------- dialog */

interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Footer buttons. */
  actions?: ReactNode;
  wide?: boolean;
}

/** Modal dialog (libadwaita message-dialog look). Esc / backdrop closes it. */
export function Dialog({
  open,
  title,
  onClose,
  children,
  actions,
  wide,
}: DialogProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    ref.current
      ?.querySelector<HTMLElement>('input, textarea, select, button')
      ?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className='ss-dialog-backdrop'
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        className={cx('ss-dialog', wide && 'ss-dialog--wide')}
        role='dialog'
        aria-modal='true'
        aria-labelledby={id}
      >
        <header className='ss-dialog__head'>
          <h2 id={id}>{title}</h2>
          <Btn icon variant='ghost' title='Đóng' onClick={onClose}>
            <X size={16} />
          </Btn>
        </header>
        <div className='ss-dialog__body'>{children}</div>
        {actions && <footer className='ss-dialog__foot'>{actions}</footer>}
      </div>
    </div>
  );
}

interface ConfirmProps {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function Confirm({
  open,
  title,
  text,
  confirmLabel,
  onConfirm,
  onClose,
}: ConfirmProps) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onClose}
      actions={
        <>
          <Btn onClick={onClose}>Huỷ</Btn>
          <Btn
            variant='danger'
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Btn>
        </>
      }
    >
      <p className='ss-muted'>{text}</p>
    </Dialog>
  );
}

/* -------------------------------------------------------------- misc */

export function Empty({
  icon,
  title,
  text,
  children,
}: {
  icon: ReactNode;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className='ss-empty'>
      <span className='ss-empty__icon'>{icon}</span>
      <p className='ss-empty__title'>{title}</p>
      {text && <p className='ss-empty__text'>{text}</p>}
      {children}
    </div>
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cx('ss-card', className)}>{children}</div>;
}

export function Spinner({ label = 'Đang tải...' }: { label?: string }) {
  return (
    <p className='ss-spinner' role='status'>
      <span aria-hidden /> {label}
    </p>
  );
}
