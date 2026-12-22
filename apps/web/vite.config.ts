import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Twenty-Nine (29) Card Game',
        short_name: '29 Cards',
        description: '4-player South Asian 29 card game — Online P2P, Offline Hotspot & Bots',
        theme_color: '#0f3d2e',
        background_color: '#0f3d2e',
        display: 'standalone',
        orientation: 'any',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        cleanupOutdatedCaches: true
      }
    })
  ],
  build: {
    target: 'es2022',
    minify: 'esbuild',
    sourcemap: false
  }
});
