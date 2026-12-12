import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Lets one tunnel serve both the app and the backend: build with
  // VITE_BACKEND_URL=/ and run `vite preview` next to the backend on :3000.
  preview: {
    allowedHosts: ['.trycloudflare.com'],
    proxy: {
      '/socket.io': { target: 'http://localhost:3000', ws: true },
      '/audio': { target: 'http://localhost:3000' },
      '/rooms': {
        target: 'http://localhost:3000',
        // Page loads of the /rooms route get the SPA, API calls go through.
        bypass: (req) =>
          req.headers.accept?.includes('text/html') ? '/index.html' : undefined,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
