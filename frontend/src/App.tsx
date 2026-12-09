import { BrowserRouter } from 'react-router-dom';
import PlayerEngine from '@/core/player/PlayerEngine';
import SessionSync from '@/core/SessionSync';
import ThemeProvider from '@/core/ThemeProvider';
import ThemedRoutes from '@/core/ThemedRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <SessionSync />
      {/* One global player, outside the themes: switching theme never stops music. */}
      <PlayerEngine />
      <ThemeProvider>
        <ThemedRoutes />
      </ThemeProvider>
    </BrowserRouter>
  );
}
