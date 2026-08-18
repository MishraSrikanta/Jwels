import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_TITLE, SHOP_LOADING_NAME, platform } from './src/config/site.config.js';

const root = path.dirname(fileURLToPath(import.meta.url));

/**
 * index.html cannot import the site config, so the brand used to be typed into
 * it by hand — the one place a rename silently missed. These tokens are filled
 * in from the config instead, at dev-server time and at build time alike.
 *
 * `order: 'pre'` runs this before Vite's own %ENV% substitution, so the tokens
 * are gone by the time that sees the file.
 */
function siteConfigHtml(): Plugin {
  const values: Record<string, string> = {
    '%APP_TITLE%': APP_TITLE,
    '%APP_MARK%': SHOP_LOADING_NAME,
    '%APP_DESCRIPTION%': platform.description,
  };

  const escapeHtml = (s: string) => s
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  return {
    name: 'site-config-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return Object.entries(values).reduce(
          (out, [token, value]) => out.replaceAll(token, escapeHtml(String(value ?? ''))),
          html,
        );
      },
    },
  };
}

export default defineConfig({
  plugins: [siteConfigHtml(), react()],
  resolve: {
    alias: {
      // The one file that carries all branding, copy and imagery.
      '@config': path.resolve(root, 'src/config/site.config.js'),
      '@': path.resolve(root, 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      // Same-origin in dev, so no CORS and no absolute API URLs in the app code.
      // Point VITE_API_PROXY at your API when it is not on :4000.
      '/api': { target: process.env.VITE_API_PROXY ?? 'http://localhost:4000', changeOrigin: true },
      '/uploads': { target: process.env.VITE_API_PROXY ?? 'http://localhost:4000', changeOrigin: true },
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
