import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Kinetiq — Physics, made clear',
        short_name: 'Kinetiq',
        description: 'Scan a physics question and learn the reasoning, one step at a time.',
        theme_color: '#173f35',
        background_color: '#f5f5ef',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        globIgnores: ['ocr/**/*', '**/heic2any-*.js'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: /\/assets\/heic2any-.*\.js$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'kinetiq-heic-converter',
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            urlPattern: /\/ocr\/.*\.(?:js|wasm|gz)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'kinetiq-ocr-engine',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] }
            }
          }
        ]
      },
      devOptions: { enabled: false }
    })
  ],
  server: {
    host: '0.0.0.0',
    allowedHosts: true
  },
  build: {
    // The 1.35 MB HEIC converter is lazy-loaded only for iPhone HEIC/HEIF files.
    chunkSizeWarningLimit: 1500
  }
});
