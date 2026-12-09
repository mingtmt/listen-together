import type { ReactNode } from 'react';

/** Album sleeve thumbnail with the vermilion duotone treatment (see styles.css). */
export function Sleeve({
  src,
  className = '',
}: {
  src: string;
  className?: string;
}) {
  return (
    <span className={`vn-sleeve vn-duo ${className}`}>
      <img src={src} alt='' loading='lazy' />
    </span>
  );
}

/** Magazine-style page opener: "No. 01 ── The Collection" + giant headline. */
export function PageHead({
  no,
  kicker,
  title,
  aside,
}: {
  no: string;
  kicker: string;
  title: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className='vn-pagehead'>
      <p className='vn-pagehead__meta'>
        <span className='vn-no'>No. {no}</span>
        <span className='vn-rule' aria-hidden />
        <span>{kicker}</span>
      </p>
      <div className='vn-pagehead__row'>
        <h1 className='vn-h1'>{title}</h1>
        {aside && <div className='vn-pagehead__aside'>{aside}</div>}
      </div>
    </header>
  );
}

/** Errors are presented as an erratum note. */
export function Erratum({ children }: { children: ReactNode }) {
  return (
    <p role='alert' className='vn-erratum'>
      <span className='vn-erratum__tag'>Đính chính</span>
      <span>{children}</span>
    </p>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className='vn-note'>{children}</p>;
}

export function Field({
  label,
  className = '',
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`vn-field ${className}`}>
      <span className='vn-label'>{label}</span>
      {children}
    </label>
  );
}

/** Minimal glyph button used for transport / row actions. */
export function Glyph({
  label,
  active,
  className = '',
  ...rest
}: {
  label: string;
  /** Pass a boolean for toggle buttons (sets aria-pressed). */
  active?: boolean;
} & Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'title' | 'aria-label'
>) {
  return (
    <button
      type='button'
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={`vn-glyph ${active ? 'is-on' : ''} ${className}`}
      {...rest}
    />
  );
}
