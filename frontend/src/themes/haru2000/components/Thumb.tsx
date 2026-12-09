import { cx } from '../lib';

/** Small square-ish thumbnail with a CD-case look. */
export default function Thumb({
  src,
  className,
}: {
  src?: string;
  className?: string;
}) {
  return (
    <span className={cx('h-thumb', className)} aria-hidden='true'>
      {src ? <img src={src} alt='' loading='lazy' /> : null}
    </span>
  );
}
