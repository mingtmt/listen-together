import type { LucideIcon } from 'lucide-react';
import { cx } from './cx';

export type AppTint = 'blue' | 'orange' | 'green' | 'slate' | 'violet' | 'rose';

/** Squircle app tile with a gradient, like the desktop dock icons. */
export function AppIcon({
  icon: Icon,
  tint,
  size = 44,
  className,
}: {
  icon: LucideIcon;
  tint: AppTint;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cx('ss-appicon', `ss-appicon--${tint}`, className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Icon size={Math.round(size * 0.5)} strokeWidth={2.1} />
    </span>
  );
}
