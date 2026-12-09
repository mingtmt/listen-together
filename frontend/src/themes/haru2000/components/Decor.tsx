import { NoteGlyph, Sparkle } from './Gadgets';
import { vars } from '../lib';

const SPARKLES: [
  x: number,
  y: number,
  size: number,
  delay: number,
  tone: number,
][] = [
  [6, 8, 18, 0, 0],
  [14, 22, 10, 1.2, 1],
  [24, 6, 8, 0.6, 2],
  [33, 15, 22, 2.1, 0],
  [45, 5, 9, 0.3, 1],
  [58, 12, 14, 1.7, 2],
  [67, 4, 8, 2.6, 0],
  [78, 18, 26, 0.9, 0],
  [88, 8, 10, 1.4, 1],
  [95, 24, 8, 2.3, 2],
  [3, 38, 9, 1.9, 2],
  [10, 52, 14, 0.4, 0],
  [20, 68, 8, 2.8, 1],
  [31, 40, 8, 1.1, 2],
  [52, 30, 8, 0.8, 1],
  [72, 40, 10, 2.5, 2],
  [92, 46, 16, 0.2, 0],
  [97, 62, 8, 1.6, 1],
  [8, 80, 11, 2.2, 1],
  [26, 90, 16, 0.7, 0],
  [44, 78, 8, 1.3, 2],
  [62, 88, 9, 2.7, 1],
  [80, 74, 12, 0.1, 2],
  [90, 92, 18, 1.8, 0],
];

const NOTES: [
  x: number,
  y: number,
  size: number,
  delay: number,
  dbl: boolean,
][] = [
  [4, 28, 34, 0, false],
  [88, 14, 36, 2, true],
  [14, 62, 28, 4, true],
  [76, 56, 30, 1, false],
  [94, 78, 26, 3, true],
  [40, 90, 28, 5, false],
];

/** Soft lavender desktop wallpaper with twinkling sparkles and floating notes. */
export default function DesktopBackdrop() {
  return (
    <div className='h-backdrop' aria-hidden='true'>
      <div className='h-backdrop-glow' />
      {SPARKLES.map(([x, y, size, delay, tone], i) => (
        <Sparkle
          key={i}
          className='h-spark'
          style={vars({
            '--x': `${x}%`,
            '--y': `${y}%`,
            '--s': `${size}px`,
            '--d': `${delay}s`,
            '--tone': tone,
          })}
        />
      ))}
      {NOTES.map(([x, y, size, delay, dbl], i) => (
        <NoteGlyph
          key={i}
          double={dbl}
          className='h-float-note'
          style={vars({
            '--x': `${x}%`,
            '--y': `${y}%`,
            '--s': `${size}px`,
            '--d': `${delay}s`,
          })}
        />
      ))}
    </div>
  );
}
