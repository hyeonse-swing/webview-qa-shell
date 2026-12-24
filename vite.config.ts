import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const qaPort = Number(process.env.QA_PORT ?? 8090);
const qaHost = process.env.QA_ALLOW_LAN === '1' ? '0.0.0.0' : '127.0.0.1';

export default defineConfig({
  plugins: [react()],
  server: {
    host: qaHost,
    port: qaPort,
    strictPort: true,
  },
  preview: {
    host: qaHost,
    port: qaPort,
    strictPort: true,
  },
});
