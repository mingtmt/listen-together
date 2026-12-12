import { useAuth, useTheme } from '@/core/hooks';
import EqPanel from './EqPanel';
import { btnGhost, card, pageTitle } from './styles';

export default function Settings() {
  const { themes, themeId, setTheme } = useTheme();
  const { user, logout } = useAuth();

  return (
    <div className='flex flex-col gap-6'>
      <h1 className={pageTitle}>Cài đặt</h1>

      <section>
        <h2 className='mb-2 font-semibold'>Giao diện</h2>
        <div className='grid gap-3 sm:grid-cols-3'>
          {themes.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`${card} text-left ${t.id === themeId ? 'ring-2 ring-indigo-500' : ''}`}
            >
              <span
                className='mb-2 flex h-16 items-end rounded p-2 text-lg'
                style={{
                  background: t.preview.background,
                  color: t.preview.accent,
                  fontFamily: t.preview.fontFamily,
                }}
              >
                {t.name}
              </span>
              <span className='block text-sm text-slate-600'>
                {t.description}
              </span>
            </button>
          ))}
        </div>
      </section>

      <EqPanel />

      <section className={card}>
        <h2 className='mb-2 font-semibold'>Tài khoản</h2>
        <p className='mb-3 text-sm text-slate-600'>
          Đăng nhập với tên: {user?.name}
        </p>
        <button className={btnGhost} onClick={logout}>
          Đăng xuất
        </button>
      </section>
    </div>
  );
}
