import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'OzonDelivery',
      formats: ['iife'],
      fileName: () => 'ozon-delivery.min.js',
    },
    outDir: 'dist',
    emptyOutDir: true,
  },
});
