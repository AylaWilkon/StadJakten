/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
const base = process.env.PAGES_BASE || '/'
export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      workbox: {
        // woff2 only: every browser that runs this app supports it, so the
        // legacy woff copies fontsource also emits stay out of the precache.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3,m4a}'],
      },
      manifest: {
        name: 'StädJakten',
        short_name: 'StädJakten',
        description:
          'Städspel för barnen – samla poäng genom att hjälpa till hemma',
        lang: 'sv',
        theme_color: '#1f6f63',
        background_color: '#fffaf0',
        display: 'standalone',
        start_url: base,
        scope: base,
        id: base,
        icons: [
          {
            src: base + 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: base + 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: base + 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: base + 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
  },
})
