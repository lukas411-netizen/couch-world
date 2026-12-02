import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        workshop: resolve(__dirname, 'workshop.html'),
        keira: resolve(__dirname, 'keira.html'),
      },
    },
  },
});
