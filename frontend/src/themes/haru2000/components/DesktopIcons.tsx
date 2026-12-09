import { Link, useLocation } from 'react-router-dom';
import { FolderHeart, IpodGadget } from './Gadgets';
import { NAV, isNavActive } from './nav';

/** Desktop shortcut icons (lg+); mirror the taskbar navigation. */
export default function DesktopIcons() {
  const { pathname } = useLocation();
  return (
    <aside className='h-icons' aria-label='Lối tắt trên desktop'>
      {NAV.map((item, i) => {
        const active = isNavActive(item, pathname);
        return (
          <Link
            key={item.to}
            to={item.to}
            className='h-icon'
            data-active={active}
            data-tone={i % 4}
            aria-current={active ? 'page' : undefined}
          >
            <span className='h-icon-tile'>
              <item.Icon size={26} aria-hidden='true' />
            </span>
            <span className='h-icon-label'>{item.label}</span>
          </Link>
        );
      })}
      <FolderHeart className='h-icons-folder' />
      <IpodGadget className='h-icons-ipod' />
    </aside>
  );
}
