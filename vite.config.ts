import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Nine Lives: Night Boda',
        short_name: 'Nine Lives',
        description: 'A haunted boda safety game.',
        theme_color: '#0b0d14',
        background_color: '#0b0d14',
        display: 'standalone',
        icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,glb,mp3,m4a,woff2,webp}'] },
    }),
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 600 },
  test: { include: ['src/**/*.test.ts'] },
} as import('vite').UserConfig);
