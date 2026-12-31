import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative URLs work both locally and at GitHub Pages project-site URLs.
  base: './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  preview: { host: '0.0.0.0', port: 4173, strictPort: true },
  build: {
    chunkSizeWarningLimit: 4000,
  },
});
