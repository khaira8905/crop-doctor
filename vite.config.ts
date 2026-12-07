import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Crop Doctor · फसल डॉक्टर',
        short_name: 'Crop Doctor',
        description: 'Offline crop disease and nutrient check for farmers, in Hindi and English.',
        theme_color: '#166534',
        background_color: '#f7f5ee',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        // The model and the WebAssembly runtime must be cached for offline use.
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,onnx,json,wasm,mjs}'],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
  optimizeDeps: { exclude: ['onnxruntime-web'] },
})
