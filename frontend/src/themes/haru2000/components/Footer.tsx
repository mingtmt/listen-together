import { Heart, Star } from 'lucide-react';

/** Tagline strip at the bottom of the desktop. */
export default function Footer() {
  return (
    <footer className='h-footer'>
      <Heart size={16} fill='currentColor' aria-hidden='true' />
      <p>Nghe lại những điều tốt đẹp cho đến khi chúng trở thành chính bạn.</p>
      <span className='h-footer-tag'>
        @listen.together
        <Star size={15} fill='currentColor' aria-hidden='true' />
      </span>
    </footer>
  );
}
