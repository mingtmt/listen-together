import { useBeat } from '@/core/hooks';
import { cx, vars } from '../lib';

/** Pixel equalizer; animation speed follows the BPM and only runs while playing. */
export function EqBars({
  count = 30,
  className,
}: {
  count?: number;
  className?: string;
}) {
  const { bpm, playing } = useBeat();
  return (
    <div
      className={cx('h-eq', className)}
      data-playing={playing}
      style={vars({ '--bpm': bpm })}
      aria-hidden='true'
    >
      {Array.from({ length: count }, (_, i) => {
        const base = 28 + ((i * 37 + (i % 4) * 17) % 62);
        return (
          <i
            key={i}
            style={vars({
              '--base': `${base}%`,
              '--mult': 1 + (i % 3) * 0.5,
              '--delay': `${-((i * 131) % 900)}ms`,
            })}
          />
        );
      })}
    </div>
  );
}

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
