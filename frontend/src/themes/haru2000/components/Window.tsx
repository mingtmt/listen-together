import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  Activity,
  Disc3,
  Folder,
  Heart,
  ListMusic,
  Lock,
  Music,
  Plus,
  Radio,
  Search,
  Settings,
  Sparkles,
  SlidersVertical,
  Star,
  TriangleAlert,
  Users,
  Volume2,
  type LucideIcon,
} from 'lucide-react';
import { cx } from '../lib';

const ICONS = {
  heart: Heart,
  music: Music,
  star: Star,
  folder: Folder,
  cd: Disc3,
  list: ListMusic,
  settings: Settings,
  users: Users,
  lock: Lock,
  radio: Radio,
  sparkles: Sparkles,
  search: Search,
  plus: Plus,
  eq: SlidersVertical,
  wave: Activity,
  alert: TriangleAlert,
  volume: Volume2,
} satisfies Record<string, LucideIcon>;

export type WindowIcon = keyof typeof ICONS;

interface WindowProps {
  title: string;
  icon?: WindowIcon;
  tone?: 'lav' | 'pink';
  className?: string;
  bodyClassName?: string;
  /** Minimize box really collapses the body. */
  collapsible?: boolean;
  /** Start minimized (only with `collapsible`). */
  defaultCollapsed?: boolean;
  /** Close box becomes a real button. */
  onClose?: () => void;
  /** Extra node rendered in the title bar, before the window boxes. */
  actions?: ReactNode;
  titleTag?: 'h2' | 'p';
  style?: CSSProperties;
  children: ReactNode;
}

/** Retro desktop window: title bar with icon, title and 3 window boxes. */
export default function Window({
  title,
  icon = 'heart',
  tone = 'lav',
  className,
  bodyClassName,
  collapsible = false,
  defaultCollapsed = false,
  onClose,
  actions,
  titleTag: Title = 'h2',
  style,
  children,
}: WindowProps) {
  const [collapsed, setCollapsed] = useState(collapsible && defaultCollapsed);
  const Icon = ICONS[icon];

  return (
    <section
      className={cx('hw', tone === 'pink' && 'hw--pink', className)}
      data-collapsed={collapsed}
      style={style}
    >
      <header className='hw-bar'>
        <span className='hw-ico' aria-hidden='true'>
          <Icon size={15} fill={icon === 'heart' ? 'currentColor' : 'none'} />
        </span>
        <Title className='hw-title'>{title}</Title>
        {actions}
        <div className='hw-ctrls'>
          {collapsible ? (
            <button
              type='button'
              className='hw-box'
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Mở rộng cửa sổ' : 'Thu nhỏ cửa sổ'}
              aria-expanded={!collapsed}
            >
              <svg
                viewBox='0 0 10 10'
                width='10'
                height='10'
                aria-hidden='true'
              >
                <rect x='1' y='7' width='8' height='2' fill='currentColor' />
              </svg>
            </button>
          ) : (
            <span className='hw-box' aria-hidden='true'>
              <svg viewBox='0 0 10 10' width='10' height='10'>
                <rect x='1' y='7' width='8' height='2' fill='currentColor' />
              </svg>
            </span>
          )}
          <span className='hw-box hw-box--max' aria-hidden='true'>
            <svg viewBox='0 0 10 10' width='10' height='10'>
              <rect
                x='1.5'
                y='1.5'
                width='7'
                height='7'
                fill='none'
                stroke='currentColor'
                strokeWidth='1.8'
              />
            </svg>
          </span>
          {onClose ? (
            <button
              type='button'
              className='hw-box hw-box--close'
              onClick={onClose}
              aria-label='Đóng cửa sổ'
            >
              <svg
                viewBox='0 0 10 10'
                width='10'
                height='10'
                aria-hidden='true'
              >
                <path
                  d='M2 2 L8 8 M8 2 L2 8'
                  stroke='currentColor'
                  strokeWidth='1.9'
                  strokeLinecap='round'
                />
              </svg>
            </button>
          ) : (
            <span className='hw-box hw-box--close' aria-hidden='true'>
              <svg viewBox='0 0 10 10' width='10' height='10'>
                <path
                  d='M2 2 L8 8 M8 2 L2 8'
                  stroke='currentColor'
                  strokeWidth='1.9'
                  strokeLinecap='round'
                />
              </svg>
            </span>
          )}
        </div>
      </header>
      <div className={cx('hw-body', bodyClassName)}>{children}</div>
    </section>
  );
}
