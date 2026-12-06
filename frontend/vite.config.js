import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: 'src',
  base: './',
  publicDir: '../../data',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./src/index.html', import.meta.url)),
        wishes: fileURLToPath(new URL('./src/petits-souhaits/index.html', import.meta.url))
      }
    }
  },
  server: {
    port: 5173,
    open: true,
    fs: {
      allow: ['..', '../..']
    }
  }
});
