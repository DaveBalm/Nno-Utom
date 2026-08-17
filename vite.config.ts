import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',

      // Cache app shell + static assets
      includeAssets: ['nno-utom-logo.png', 'favicon.svg', 'icons.svg'],

      manifest: {
        name: 'Nno Utom',
        short_name: 'Nno Utom',
        description: 'Find verified artisans in Uyo & Eket, Akwa Ibom',
        theme_color: '#FF7A00',
        background_color: '#FFF6ED',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'nno-utom-logo.png', sizes: '192x192', type: 'image/png' },
          { src: 'nno-utom-logo.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },

      workbox: {
        // ← CRITICAL: prevents Chrome offline error page
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/sitemap\.xml$/, /^\/google.*\.html$/],

        runtimeCaching: [
          // Dataset JSON — network first, 1 week cache fallback
          {
            urlPattern: /\/nno_utom_merged\.json/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'artisan-data',
              networkTimeoutSeconds: 5,
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 7 },
            },
          },
          // Brand logo — cache first (rarely changes)
          {
            urlPattern: /\/nno-utom-logo\.png/,
            handler: 'CacheFirst',
            options: { cacheName: 'brand-assets', expiration: { maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
          // Google Fonts — stale while revalidate
          {
            urlPattern: /fonts\.(googleapis|gstatic)\.com/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts' },
          },
          // Nominatim geocoding — network first, 24h cache
          {
            urlPattern: /nominatim\.openstreetmap\.org/,
            handler: 'NetworkFirst',
            options: { cacheName: 'geocode-cache', networkTimeoutSeconds: 3, expiration: { maxAgeSeconds: 86400 } },
          },
        ],
      },
    }),
  ],
})
