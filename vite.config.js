import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const page = (name) => fileURLToPath(new URL(name, import.meta.url));

export default defineConfig({
  // On GitHub Pages the site lives under /<repo-name>/ — the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH || '/',
  // Spotify only accepts http://127.0.0.1 (not "localhost") as a local redirect URI.
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 5173, strictPort: true },
  build: {
    rollupOptions: {
      input: {
        main: page('index.html'),
        cards: page('cards.html'),
        callback: page('callback.html'),
      },
    },
  },
});
