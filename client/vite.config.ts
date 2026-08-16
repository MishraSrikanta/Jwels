import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // The one file that carries all branding, copy and imagery.
      '@config': path.resolve(root, '../shared/site.config.js'),
      '@': path.resolve(root, 'src'),
    },
  },
  server: {
    port: 5173,
    // shared/ lives above the client root, so Vite needs explicit permission.
    fs: { allow: [path.resolve(root, '..')] },
    proxy: {
      // Same-origin in dev, so no CORS and no absolute API URLs in the app code.
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
      '/uploads': { target: 'http://localhost:4000', changeOrigin: true },
    },
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // recharts is only needed on a few console routes — keep it out
        // of the entry chunk so the storefront's first paint stays fast.
        manualChunks: {
          charts: ['recharts'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});
