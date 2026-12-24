import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/dopamine-love/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        id: '/dopamine-love/',
        name: 'Dopamine-love',
        short_name: 'Dopamine',
        description: '좋아하는 공연과 야구 직관의 순간을 기록하는 나만의 아카이브',
        theme_color: '#0C0C0E',
        background_color: '#0C0C0E',
        display: 'standalone',
        start_url: '/dopamine-love/',
        scope: '/dopamine-love/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'] },
    }),
  ],
});
