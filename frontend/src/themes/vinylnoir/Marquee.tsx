import type { ReactNode } from 'react';

/** Now-playing ticker. Decorative: the same info is in the deck proper. */
export default function Marquee({
  children,
  paused,
  className = '',
}: {
  children: ReactNode;
  paused: boolean;
  className?: string;
}) {
  const group = (
    <span className='vn-marquee__group'>
      {[0, 1, 2].map((i) => (
        <span key={i} className='vn-marquee__item'>
          {children}
        </span>
      ))}
    </span>
  );
  return (
    <div
      className={`vn-marquee ${paused ? 'is-paused' : ''} ${className}`}
      aria-hidden
    >
      <div className='vn-marquee__track'>
        {group}
        {group}
      </div>
    </div>
  );
}
