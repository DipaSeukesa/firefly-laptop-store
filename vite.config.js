import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const buildTimestamp = new Date();
const appVersion =
  buildTimestamp
    .toLocaleDateString('id-ID', {
      timeZone: 'Asia/Makassar',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    })
    .replace(/\//g, '.') +
  '.' +
  buildTimestamp
    .toLocaleTimeString('id-ID', {
      timeZone: 'Asia/Makassar',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    .replace(/[:.]/g, '.');

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    "__APP_VERSION__": JSON.stringify(appVersion),
  }
})