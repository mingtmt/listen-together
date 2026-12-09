import type { CSSProperties, ReactNode } from 'react';
import { Sprite } from './Pixel';
import type { SpriteName } from './sprites';

/** Page heading: tiny English "chapter" tag + big Vietnamese title. */
export function Heading({
  tag,
  title,
  icon,
  children,
}: {
  tag: string;
  title: string;
  icon?: SpriteName;
  children?: ReactNode;
}) {
  return (
    <header className='sq-heading'>
      <div className='min-w-0'>
        <p className='sq-eyebrow'>
          {icon && <Sprite name={icon} px={2} className='mr-2 inline-block' />}
          {tag}
        </p>
        <h1 className='sq-title'>{title}</h1>
      </div>
      {children && <div className='sq-heading__aside'>{children}</div>}
    </header>
  );
}

/** Labelled form field (label text is the accessible name). */
export function Field({
  label,
  children,
  className = '',
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`sq-field ${className}`}>
      <span className='sq-label'>{label}</span>
      {children}
    </label>
  );
}

interface HpBarProps {
  /** Short ASCII caption shown beside the bar (e.g. TIME, VOL). */
  caption: string;
  label: string;
  value: number;
  max?: number;
  step?: number;
  tone?: 'time' | 'vol';
  disabled?: boolean;
  onChange: (value: number) => void;
  left?: ReactNode;
  right?: ReactNode;
  className?: string;
}

/** HP-bar styled range input (the native range keeps keyboard + a11y). */
export function HpBar({
  caption,
  label,
  value,
  max = 100,
  step = 1,
  tone = 'time',
  disabled,
  onChange,
  left,
  right,
  className = '',
}: HpBarProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={`sq-hpwrap ${className}`}>
      <span className='sq-hpcap'>{caption}</span>
      {left}
      <input
        type='range'
        min={0}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`sq-hp sq-hp--${tone}`}
        style={{ '--v': `${pct}%` } as CSSProperties}
      />
      {right}
    </div>
  );
}

/** Small pixel badge ("PARTY LEADER", "của bạn"...). */
export function Badge({
  children,
  tone = 'violet',
}: {
  children: ReactNode;
  tone?: 'violet' | 'gold' | 'red' | 'green';
}) {
  return <span className={`sq-badge sq-badge--${tone}`}>{children}</span>;
}

interface SongCardProps {
  title: string;
  /** "LV" value (index / queue position). */
  lv: number | string;
  /** Stats line: artist · mood · ... */
  stats?: string;
  tags?: string[];
  quote?: string;
  /** Thumbnail url; omit for the decorative heart portrait. */
  art?: string;
  favorite?: boolean;
  active?: boolean;
  /** Horizontal compact layout (list view / queue). */
  compact?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  as?: 'li' | 'article' | 'div';
}

/** A song presented as an RPG "party member" character card. */
export function SongCard({
  title,
  lv,
  stats,
  tags,
  quote,
  art,
  favorite,
  active,
  compact,
  actions,
  children,
  className = '',
  as: Tag = 'article',
}: SongCardProps) {
  return (
    <Tag
      className={`sq-box sq-songcard ${compact ? 'sq-songcard--compact' : ''} ${active ? 'sq-songcard--active' : ''} ${className}`}
    >
      <div className='sq-songcard__art'>
        {art ? (
          <img src={art} alt='' loading='lazy' />
        ) : (
          <div className='sq-songcard__noart'>
            <Sprite name='heartBig' px={6} className='sq-heart-color' />
            <Sprite name='sparkle' px={2} className='sq-songcard__spark' />
          </div>
        )}
        <span className='sq-songcard__scan' aria-hidden />
        {favorite && (
          <Sprite
            name='heartRed'
            px={3}
            className='sq-songcard__fav'
            title='Yêu thích'
          />
        )}
      </div>
      <div className='sq-songcard__body'>
        <div className='sq-songcard__head'>
          <h3 className='sq-songcard__name' title={title}>
            {title}
          </h3>
          <span className='sq-lv'>
            LV {lv}
            <Sprite name='heart' px={2} className='ml-1 inline-block' />
          </span>
        </div>
        {stats && <p className='sq-stats'>{stats}</p>}
        {tags && tags.length > 0 && (
          <p className='sq-tags'>{tags.map((t) => `#${t}`).join(' ')}</p>
        )}
        {quote && <blockquote className='sq-quote'>{quote}</blockquote>}
        {children}
        {actions && <div className='sq-songcard__actions'>{actions}</div>}
      </div>
    </Tag>
  );
}
