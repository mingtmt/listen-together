import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useReducedMotion } from './hooks';
import { Sprite } from './Pixel';

interface TypewriterProps {
  text: string;
  /** ms per tick. */
  speed?: number;
  /** Show the blinking ▼ once the line is complete. */
  more?: boolean;
}

/** "* typewriter" text. Screen readers get the full text immediately. */
export function Typewriter({ text, speed = 28, more = false }: TypewriterProps) {
  const reduced = useReducedMotion();
  const [state, setState] = useState({ text, n: 0 });
  const n = reduced ? text.length : state.text === text ? state.n : 0;
  const done = n >= text.length;

  useEffect(() => {
    if (reduced) return;
    const step = Math.max(1, Math.ceil(text.length / 90));
    let i = 0;
    const id = setInterval(() => {
      i = Math.min(text.length, i + step);
      setState({ text, n: i });
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed, reduced]);

  return (
    <>
      <span className='sr-only'>{text}</span>
      <span aria-hidden>
        {text.slice(0, n)}
        {!done && <span className='sq-caret' />}
      </span>
      {more && done && <span className='sq-more' aria-hidden />}
    </>
  );
}

interface DialogueProps {
  text: string;
  tone?: 'normal' | 'bad' | 'good';
  /** Red heart bullet (like the RPG soul marker). */
  heart?: boolean;
  /** Announce to assistive tech as an alert (errors). */
  alert?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  speed?: number;
}

/** Classic RPG dialogue box: "* text" typed out with a blinking ▼. */
export function Dialogue({
  text,
  tone = 'normal',
  heart = true,
  alert = false,
  className = '',
  style,
  children,
  speed,
}: DialogueProps) {
  return (
    <div
      className={`sq-box sq-dialogue sq-dialogue--${tone} ${className}`}
      style={style}
      role={alert ? 'alert' : undefined}
    >
      <div className='flex items-start gap-3'>
        {heart && (
          <Sprite
            name='heartRed'
            px={3}
            className='sq-dialogue__heart mt-[7px] shrink-0'
          />
        )}
        <p className='sq-dialogue__text min-w-0'>
          <span aria-hidden>* </span>
          <Typewriter text={text} speed={speed} more />
        </p>
      </div>
      {children}
    </div>
  );
}

/** Static dialogue line (no animation) for inline validation/status messages. */
export function Say({
  tone = 'normal',
  children,
  className = '',
  alert = false,
}: {
  tone?: 'normal' | 'bad' | 'good' | 'dim';
  children: ReactNode;
  className?: string;
  alert?: boolean;
}) {
  return (
    <p
      className={`sq-say sq-say--${tone} ${className}`}
      role={alert ? 'alert' : undefined}
    >
      <span aria-hidden>* </span>
      {children}
    </p>
  );
}

/** "* Đang tải..." with a blinking block cursor. */
export function Loading({ children }: { children: ReactNode }) {
  return (
    <p className='sq-say sq-say--dim' role='status'>
      <span aria-hidden>* </span>
      {children}
      <span className='sq-caret' aria-hidden />
    </p>
  );
}
