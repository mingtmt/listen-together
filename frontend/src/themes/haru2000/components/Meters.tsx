import { cx, vars } from '../lib';

/** Segmented pink progress bar ("07/10"). */
export function SegBar({
  value,
  segments = 10,
  className,
}: {
  /** 0..100 */
  value: number;
  segments?: number;
  className?: string;
}) {
  const filled = Math.round((value / 100) * segments);
  return (
    <div
      className={cx('h-seg', className)}
      role='progressbar'
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      aria-label='Tiến trình phát'
    >
      {Array.from({ length: segments }, (_, i) => (
        <i key={i} data-on={i < filled} />
      ))}
    </div>
  );
}

/** Indeterminate segmented loader. */
export function LoadingBar({
  label = 'Đang tải...',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div className={cx('h-loading', className)} role='status'>
      <div className='h-seg h-seg--busy' aria-hidden='true'>
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} style={vars({ '--i': i })} />
        ))}
      </div>
      <span>{label}</span>
    </div>
  );
}
