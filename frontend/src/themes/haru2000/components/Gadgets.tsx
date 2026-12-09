import { useId } from 'react';
import { useBeat } from '@/core/hooks';
import { cx, vars } from '../lib';

/* Hand drawn (CSS / inline SVG) gadgets: CD, cassette, boombox, CD player... */

const STROKE = '#5f5bb8';
const HEART_PATH =
  'M12 21 C5 15 1 11.5 1 7.2 C1 3.8 3.6 1.5 6.6 1.5 C8.8 1.5 10.9 2.8 12 4.7 C13.1 2.8 15.2 1.5 17.4 1.5 C20.4 1.5 23 3.8 23 7.2 C23 11.5 19 15 12 21Z';

export function Sparkle({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox='0 0 24 24'
      className={className}
      style={style}
      aria-hidden='true'
      focusable='false'
    >
      <path
        d='M12 0 C12.8 7.5 16.5 11.2 24 12 C16.5 12.8 12.8 16.5 12 24 C11.2 16.5 7.5 12.8 0 12 C7.5 11.2 11.2 7.5 12 0Z'
        fill='currentColor'
      />
    </svg>
  );
}

export function NoteGlyph({
  className,
  style,
  double = false,
}: {
  className?: string;
  style?: React.CSSProperties;
  double?: boolean;
}) {
  return (
    <svg
      viewBox='0 0 24 24'
      className={className}
      style={style}
      aria-hidden='true'
      focusable='false'
    >
      {double ? (
        <>
          <path
            d='M8 17V6l11-2v11'
            fill='none'
            stroke='currentColor'
            strokeWidth='2.4'
            strokeLinecap='round'
            strokeLinejoin='round'
          />
          <path d='M8 9l11-2' stroke='currentColor' strokeWidth='2.4' />
          <ellipse cx='5.6' cy='17.6' rx='3' ry='2.3' fill='currentColor' />
          <ellipse cx='16.6' cy='15.6' rx='3' ry='2.3' fill='currentColor' />
        </>
      ) : (
        <>
          <path
            d='M10 18V4l8 3'
            fill='none'
            stroke='currentColor'
            strokeWidth='2.4'
            strokeLinecap='round'
            strokeLinejoin='round'
          />
          <ellipse cx='7.2' cy='18' rx='3.2' ry='2.5' fill='currentColor' />
        </>
      )}
    </svg>
  );
}

export function PixelHeart({
  className,
  filled = true,
}: {
  className?: string;
  filled?: boolean;
}) {
  return (
    <svg
      viewBox='0 0 24 22'
      className={className}
      aria-hidden='true'
      focusable='false'
    >
      <path
        d={HEART_PATH}
        fill={filled ? 'currentColor' : 'none'}
        stroke='currentColor'
        strokeWidth='2'
        strokeLinejoin='round'
      />
    </svg>
  );
}

/** Iridescent compact disc. `cover` becomes the label in the middle. */
export function Cd({
  cover,
  spinning = false,
  className,
  size,
}: {
  cover?: string;
  spinning?: boolean;
  className?: string;
  size?: number | string;
}) {
  return (
    <div
      className={cx('h-cd', className)}
      data-spin={spinning}
      style={
        size
          ? vars({ '--cd': typeof size === 'number' ? `${size}px` : size })
          : undefined
      }
      aria-hidden='true'
    >
      <div className='h-cd-spin'>
        <span className='h-cd-disc' />
        {cover && <img className='h-cd-label' src={cover} alt='' />}
        <span className='h-cd-ring' />
        <span className='h-cd-hole' />
      </div>
      <span className='h-cd-sheen' />
    </div>
  );
}

export function Cassette({
  label = 'Mix tape',
  color = '#ff74b1',
  emoji,
  spinning = false,
  className,
}: {
  label?: string;
  color?: string;
  emoji?: string;
  spinning?: boolean;
  className?: string;
}) {
  const id = useId().replace(/:/g, '');
  const text = label.length > 16 ? `${label.slice(0, 15)}…` : label;
  const spokes = [0, 60, 120, 180, 240, 300];

  return (
    <svg
      viewBox='0 0 220 142'
      className={cx('h-cassette', className)}
      data-spin={spinning}
      role='img'
      aria-label={`Băng cassette ${label}`}
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect x='22' y='16' width='176' height='56' rx='7' />
        </clipPath>
      </defs>
      <rect
        x='4'
        y='6'
        width='212'
        height='130'
        rx='15'
        strokeWidth='3'
        stroke={STROKE}
        style={{ fill: `color-mix(in srgb, ${color} 22%, #f1ecff)` }}
      />
      {[
        [15, 17],
        [205, 17],
        [15, 125],
        [205, 125],
      ].map(([cx0, cy0]) => (
        <circle
          key={`${cx0}${cy0}`}
          cx={cx0}
          cy={cy0}
          r='3'
          fill={STROKE}
          opacity='.55'
        />
      ))}
      <rect
        x='22'
        y='16'
        width='176'
        height='56'
        rx='7'
        fill='#fff'
        stroke={STROKE}
        strokeWidth='2'
      />
      <g clipPath={`url(#${id}-clip)`}>
        <rect
          x='22'
          y='46'
          width='176'
          height='26'
          style={{ fill: color }}
          opacity='.85'
        />
        <rect x='22' y='46' width='176' height='3' fill='#fff' opacity='.55' />
        <text
          x='102'
          y='38'
          textAnchor='middle'
          fontSize='20'
          fontWeight='700'
          fill='#28275e'
          style={{ fontFamily: 'var(--h-font-display)' }}
        >
          {text}
        </text>
        {[40, 62, 84, 106, 128, 150, 172].map((x) => (
          <path
            key={x}
            transform={`translate(${x - 5} 52) scale(.42)`}
            d={HEART_PATH}
            fill='#fff'
            opacity='.9'
          />
        ))}
      </g>
      {emoji && (
        <text x='182' y='34' textAnchor='middle' fontSize='20'>
          {emoji}
        </text>
      )}
      <rect
        x='50'
        y='78'
        width='120'
        height='36'
        rx='18'
        fill='#3b3a78'
        stroke={STROKE}
        strokeWidth='2'
      />
      <rect x='98' y='88' width='24' height='16' rx='3' fill='#cfc7f5' />
      {[82, 138].map((x) => (
        <g
          key={x}
          className='h-reel'
          style={{ transformOrigin: `${x}px 96px` }}
        >
          <circle cx={x} cy='96' r='14' fill='#fff' />
          <circle cx={x} cy='96' r='5.5' fill='#3b3a78' />
          {spokes.map((a) => (
            <rect
              key={a}
              x={x - 1.4}
              y='83'
              width='2.8'
              height='5'
              rx='1'
              fill='#3b3a78'
              transform={`rotate(${a} ${x} 96)`}
            />
          ))}
        </g>
      ))}
      <path
        d='M40 136 L54 116 H166 L180 136Z'
        fill='#b9b1ee'
        stroke={STROKE}
        strokeWidth='2.5'
        strokeLinejoin='round'
      />
      {[72, 110, 148].map((x) => (
        <circle key={x} cx={x} cy='127' r='3' fill='#3b3a78' />
      ))}
    </svg>
  );
}

export function Boombox({ className }: { className?: string }) {
  const { bpm, playing } = useBeat();
  const speaker = (x: number) => (
    <g className='h-spk' style={{ transformOrigin: `${x}px 70px` }}>
      <circle cx={x} cy='70' r='30' fill='#3b3a78' />
      <circle cx={x} cy='70' r='22' fill='#5b58aa' />
      <circle cx={x} cy='70' r='10' fill='#cfc7f5' />
      <circle cx={x - 3} cy={67} r='3' fill='#fff' opacity='.7' />
    </g>
  );
  return (
    <svg
      viewBox='0 0 200 120'
      className={cx('h-boombox', className)}
      data-playing={playing}
      style={vars({ '--bpm': bpm })}
      aria-hidden='true'
      focusable='false'
    >
      <path
        d='M60 26 V14 Q60 8 66 8 H134 Q140 8 140 14 V26'
        fill='none'
        stroke={STROKE}
        strokeWidth='6'
        strokeLinecap='round'
      />
      <rect
        x='6'
        y='24'
        width='188'
        height='92'
        rx='13'
        fill='#cfc7f5'
        stroke={STROKE}
        strokeWidth='3'
      />
      <rect
        x='12'
        y='30'
        width='176'
        height='8'
        rx='4'
        fill='#fff'
        opacity='.55'
      />
      {speaker(46)}
      {speaker(154)}
      <rect
        x='82'
        y='44'
        width='36'
        height='24'
        rx='4'
        fill='#fff'
        stroke={STROKE}
        strokeWidth='2'
      />
      <circle cx='92' cy='56' r='5' fill='#3b3a78' />
      <circle cx='108' cy='56' r='5' fill='#3b3a78' />
      {[84, 94, 104].map((x) => (
        <rect
          key={x}
          x={x}
          y='76'
          width='8'
          height='8'
          rx='2'
          fill='#fff'
          stroke={STROKE}
          strokeWidth='1.5'
        />
      ))}
      <rect x='84' y='94' width='32' height='5' rx='2.5' fill='#fff' />
      <circle cx='104' cy='96.5' r='3' fill='#ff74b1' />
    </svg>
  );
}

export function CdPlayerGadget({ className }: { className?: string }) {
  return (
    <svg
      viewBox='0 0 210 170'
      className={cx('h-cdplayer', className)}
      aria-hidden='true'
      focusable='false'
    >
      <defs>
        <linearGradient id='haru2000-cdp' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' stopColor='#f1ecff' />
          <stop offset='1' stopColor='#b7aef0' />
        </linearGradient>
      </defs>
      <path
        d='M150 112 C190 118 200 148 176 160 C162 166 150 160 150 150'
        fill='none'
        stroke={STROKE}
        strokeWidth='3'
        strokeLinecap='round'
      />
      <circle
        cx='148'
        cy='152'
        r='7'
        fill='#d9d2f8'
        stroke={STROKE}
        strokeWidth='2.5'
      />
      <circle
        cx='168'
        cy='160'
        r='7'
        fill='#d9d2f8'
        stroke={STROKE}
        strokeWidth='2.5'
      />
      <circle
        cx='90'
        cy='86'
        r='68'
        fill='url(#haru2000-cdp)'
        stroke={STROKE}
        strokeWidth='3'
      />
      <circle
        cx='90'
        cy='82'
        r='46'
        fill='#e9e3ff'
        stroke={STROKE}
        strokeWidth='2'
      />
      <circle
        cx='90'
        cy='82'
        r='30'
        fill='#f8f5ff'
        stroke={STROKE}
        strokeWidth='2'
      />
      <path
        d='M82 70 L104 82 L82 94Z'
        fill='#ff74b1'
        stroke={STROKE}
        strokeWidth='2'
        strokeLinejoin='round'
      />
      <rect
        x='34'
        y='128'
        width='58'
        height='20'
        rx='10'
        fill='#4a4a86'
        stroke={STROKE}
        strokeWidth='2'
      />
      <text
        x='62'
        y='143'
        textAnchor='middle'
        fontSize='13'
        fill='#fff'
        style={{ fontFamily: 'var(--h-font-pixel)' }}
      >
        PLAY
      </text>
      <circle
        cx='108'
        cy='138'
        r='6'
        fill='#ff74b1'
        stroke={STROKE}
        strokeWidth='2'
      />
      <circle cx='127' cy='62' r='3' fill='#fff' opacity='.9' />
    </svg>
  );
}

export function IpodGadget({ className }: { className?: string }) {
  return (
    <svg
      viewBox='0 0 70 112'
      className={cx('h-ipod', className)}
      aria-hidden='true'
      focusable='false'
    >
      <rect
        x='3'
        y='3'
        width='64'
        height='106'
        rx='13'
        fill='#d8d1f7'
        stroke={STROKE}
        strokeWidth='3'
      />
      <rect
        x='11'
        y='11'
        width='48'
        height='38'
        rx='5'
        fill='#8d89d6'
        stroke={STROKE}
        strokeWidth='2'
      />
      <g transform='translate(25 17) scale(1)' fill='#fff'>
        <path
          d='M7 18V5l12-3v13'
          fill='none'
          stroke='#fff'
          strokeWidth='3'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
        <ellipse cx='5' cy='18.5' rx='3.5' ry='2.8' />
        <ellipse cx='17' cy='15.5' rx='3.5' ry='2.8' />
      </g>
      <circle
        cx='35'
        cy='78'
        r='23'
        fill='#fff'
        stroke={STROKE}
        strokeWidth='2.5'
      />
      <circle
        cx='35'
        cy='78'
        r='8'
        fill='#d8d1f7'
        stroke={STROKE}
        strokeWidth='2'
      />
    </svg>
  );
}

export function FolderHeart({ className }: { className?: string }) {
  return (
    <svg
      viewBox='0 0 64 56'
      className={className}
      aria-hidden='true'
      focusable='false'
    >
      <path
        d='M4 12 Q4 6 10 6 H24 L30 12 H54 Q60 12 60 18 V46 Q60 52 54 52 H10 Q4 52 4 46Z'
        fill='#ffc4de'
        stroke='#d96aa0'
        strokeWidth='2.5'
        strokeLinejoin='round'
      />
      <path d='M4 22 H60' stroke='#d96aa0' strokeWidth='2' opacity='.5' />
      <path
        transform='translate(21 26) scale(.9)'
        d={HEART_PATH}
        fill='#fff'
        stroke='#d96aa0'
        strokeWidth='2'
        strokeLinejoin='round'
      />
    </svg>
  );
}

/** Heart shaped sticker badge with up to 3 short lines. */
export function HeartSticker({
  lines = ['Hội', 'Vibe', 'Tốt'],
  className,
}: {
  lines?: string[];
  className?: string;
}) {
  return (
    <svg
      viewBox='0 0 100 92'
      className={cx('h-sticker', className)}
      role='img'
      aria-label={lines.join(' ')}
    >
      <g transform='translate(-3 -3) scale(4.35 4.25)'>
        <path
          d={HEART_PATH}
          fill='#fdf9ff'
          stroke={STROKE}
          strokeWidth='.7'
          strokeLinejoin='round'
        />
      </g>
      <g transform='translate(7 3) scale(3.75 3.7)'>
        <path
          d={HEART_PATH}
          fill='none'
          stroke='#c9c0f2'
          strokeWidth='.35'
          strokeDasharray='1 1'
        />
      </g>
      {lines.map((l, i) => (
        <text
          key={l}
          x='50'
          y={38 + i * 15}
          textAnchor='middle'
          fontSize='17'
          fontWeight='800'
          fill={i === lines.length - 1 ? '#cc2f7b' : '#28275e'}
          style={{
            fontFamily: 'var(--h-font-display)',
            letterSpacing: '.03em',
          }}
        >
          {l}
        </text>
      ))}
    </svg>
  );
}
