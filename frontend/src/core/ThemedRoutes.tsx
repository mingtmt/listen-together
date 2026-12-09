import { Suspense, use, type ReactNode } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { loadTheme } from '@/themes';
import { useAuthStore } from '@/stores/useAuthStore';
import { useThemeId } from './hooks/useTheme';

interface LocationState {
  from?: string;
}

/** Redirects to /login (remembering the URL, e.g. a room invite) when logged out. */
function RequireAuth({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  if (!user) {
    const from = location.pathname + location.search;
    return (
      <Navigate to='/login' replace state={{ from } satisfies LocationState} />
    );
  }
  return children;
}

/** Sends already logged-in users away from /login (back to where they came from). */
function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  if (user) {
    const from = (location.state as LocationState | null)?.from;
    return <Navigate to={from || '/library'} replace />;
  }
  return children;
}

function Loading() {
  return (
    <div className='flex min-h-screen items-center justify-center text-sm opacity-60'>
      Đang tải giao diện...
    </div>
  );
}

function Routed() {
  const theme = use(loadTheme(useThemeId()));
  const { Layout, pages } = theme;

  return (
    <Routes>
      <Route
        path='/login'
        element={
          <RedirectIfAuthed>
            <pages.Login />
          </RedirectIfAuthed>
        }
      />
      <Route
        element={
          <RequireAuth>
            <Layout>
              <Outlet />
            </Layout>
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to='/library' replace />} />
        <Route path='library' element={<pages.Library />} />
        <Route path='playlists' element={<pages.Playlists />} />
        <Route path='playlists/:id' element={<pages.PlaylistDetail />} />
        <Route path='rooms' element={<pages.Rooms />} />
        <Route path='room/:id' element={<pages.Room />} />
        <Route path='settings' element={<pages.Settings />} />
        <Route path='*' element={<Navigate to='/library' replace />} />
      </Route>
    </Routes>
  );
}

/** Routes rendered with the active theme's Layout and pages. */
export default function ThemedRoutes() {
  return (
    <Suspense fallback={<Loading />}>
      <Routed />
    </Suspense>
  );
}
