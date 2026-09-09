import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // TODO: proxy: { '/api': 'http://localhost:3000' } if you'd rather not enable CORS on Nest
  },
});
