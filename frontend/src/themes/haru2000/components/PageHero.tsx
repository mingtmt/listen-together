import type { ReactNode } from 'react';
import Window, { type WindowIcon } from './Window';
import { cx } from '../lib';

/** Big headline window opening every page ("THE LIFE YOU WANT IS ON REPEAT."). */
export default function PageHero({
  title,
  icon,
  headline,
  sub,
  decor,
  children,
  className,
}: {
  title: string;
  icon?: WindowIcon;
  /** Use <em> for the pink accent words. */
  headline: ReactNode;
  sub?: ReactNode;
  decor?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Window
      title={title}
      icon={icon}
      titleTag='p'
      className={cx('h-hero', className)}
      bodyClassName='h-hero-body'
    >
      <div className='h-hero-text'>
        <h1 className='h-headline h-headline--xl'>{headline}</h1>
        {sub && <p className='h-hero-sub'>{sub}</p>}
        {children && <div className='h-hero-extra'>{children}</div>}
      </div>
      {decor && (
        <div className='h-hero-decor' aria-hidden='true'>
          {decor}
        </div>
      )}
    </Window>
  );
}
