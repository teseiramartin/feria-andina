import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // El proyecto no carga archivos .env; el proxy de desarrollo es explícito.
  envDir: false,
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: process.env.FERIA_API_URL ?? 'http://127.0.0.1:3001',
        rewrite: (ruta) => ruta.replace(/^\/api/, ''),
      },
    },
  },
});
