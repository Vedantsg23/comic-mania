import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    // three.js + postprocessing live in the lazily loaded WebGL chunks (hero + vault),
    // so the first paint only ships React, the UI and the dataset.
    chunkSizeWarningLimit: 1600,
  },
});
