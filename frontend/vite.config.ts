import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Only for `npm run dev`; in Docker nginx does the proxying.
    proxy: { '/api': 'http://localhost:3000' },
  },
});
