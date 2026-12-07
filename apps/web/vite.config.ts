import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// In development the web app calls /api on its own origin and Vite forwards it to the API.
// That avoids CORS during development and mirrors how a reverse proxy would work.
const proxy = { '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:3000' };

// Staff screens, their API client and the map library get a "staff-" file name, so the service
// worker can leave them out of the precache: residents on 2G never download them.
const STAFF_MODULE =
  /[\\/]src[\\/](staff[\\/]|lib[\\/]admin\.ts)|[\\/]node_modules[\\/]leaflet[\\/]/;

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // 'prompt' instead of 'autoUpdate': an automatic reload could wipe a half-typed
      // help request. The user decides when to update (see components/PwaStatus.tsx).
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'logo.svg'],
      manifest: {
        name: 'Project Barangay',
        short_name: 'Barangay',
        description:
          'Mark yourself safe, request help, and find evacuation centers — even offline.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#ffffff',
        theme_color: '#0f2747',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precache the whole app shell so it opens with zero signal...
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        // ...except the responder screens: residents on 2G shouldn't download them. A responder
        // gets them cached the first time they open /staff (runtime cache below).
        globIgnores: ['**/staff-*.js'],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/staff-[\w.-]+\.js$/,
            handler: 'CacheFirst',
            options: { cacheName: 'staff-screens', expiration: { maxEntries: 40 } },
          },
        ],
        // Any page URL opened offline falls back to the cached app shell...
        navigateFallback: '/index.html',
        // ...except API calls, which must never be answered from the shell.
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        chunkFileNames: (chunk) =>
          chunk.moduleIds.some((id) => STAFF_MODULE.test(id))
            ? 'assets/staff-[name]-[hash].js'
            : 'assets/[name]-[hash].js',
      },
    },
  },
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
});
