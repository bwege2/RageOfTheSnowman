import { defineConfig } from 'vite';

// itch.io serves the game from a sub-folder of its CDN: every path must be relative.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2500,
    assetsInlineLimit: 0,
    rollupOptions: { input: { main: 'index.html' } },
  },
  server: { watch: { ignored: ['**/.work/**', '**/public/audio/**', '**/docs/**'] } },
});
