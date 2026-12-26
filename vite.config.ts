import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three-vendor';
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react-vendor';
          if (id.includes('/src/sdk/') || id.includes('\\src\\sdk\\')) return 'pg-sdk';
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
