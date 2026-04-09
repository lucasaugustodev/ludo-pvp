import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5000,
    open: true,
    proxy: {
      '/api': 'http://localhost:3003',
    },
  },
});
