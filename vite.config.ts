import type { IncomingMessage, ServerResponse } from 'node:http'
import { createServer, defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

type ApiModule = Record<string, ((req: Request) => Promise<Response>) | undefined>

/**
 * Runs the functions in api/ on `npm run dev` and `npm run preview`, as Vercel runs them when
 * deployed, so the field test can be tried locally. Settings come from the shell or .env.local
 * (FIELD_TEST_CODE, FIELD_STORE=memory or SUPABASE_URL + SUPABASE_SECRET_KEY, ANTHROPIC_API_KEY).
 */
function localApi(): Plugin {
  const handle = (load: (path: string) => Promise<ApiModule>) =>
    async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
      const url = new URL(req.url ?? '/', 'http://localhost')
      const name = /^\/api\/([a-z-]+)$/.exec(url.pathname)?.[1]
      if (!name) return next()
      try {
        const mod = await load(`/api/${name}.ts`).catch(() => null)
        const fn = mod?.[req.method ?? 'GET']
        if (!fn) {
          res.statusCode = mod ? 405 : 404
          return res.end()
        }
        const chunks: Buffer[] = []
        for await (const chunk of req) chunks.push(chunk as Buffer)
        const headers = new Headers()
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
        const body = chunks.length ? Buffer.concat(chunks) : undefined
        const answer = await fn(new Request(url, { method: req.method, headers, body }))
        res.statusCode = answer.status
        answer.headers.forEach((v, k) => res.setHeader(k, v))
        res.end(Buffer.from(await answer.arrayBuffer()))
      } catch (err) {
        console.error(err)
        res.statusCode = 500
        res.end(String(err))
      }
    }
  const loadEnvFiles = (mode: string) => {
    for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ''))) process.env[k] ??= v
  }
  return {
    name: 'local-api',
    configureServer(server) {
      loadEnvFiles(server.config.mode)
      server.middlewares.use(handle((path) => server.ssrLoadModule(path) as Promise<ApiModule>))
    },
    async configurePreviewServer(server) {
      loadEnvFiles(server.config.mode)
      const vite = await createServer({ configFile: false, server: { middlewareMode: true, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, appType: 'custom', logLevel: 'error' })
      server.httpServer.once('close', () => void vite.close())
      server.middlewares.use(handle((path) => vite.ssrLoadModule(path) as Promise<ApiModule>))
    },
  }
}

export default defineConfig({
  plugins: [
    localApi(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Fasal Saathi · फसल साथी',
        short_name: 'Fasal Saathi',
        description: 'Offline crop disease and nutrient check for farmers, in Hindi and English.',
        theme_color: '#0f3b2c',
        background_color: '#0f3b2c',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The model and the WebAssembly runtime must be cached for offline use.
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,webmanifest,onnx,json,wasm,mjs}'],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  optimizeDeps: { exclude: ['onnxruntime-web'] },
  // ml/ holds the training data: hundreds of thousands of files that must not be watched.
  server: { watch: { ignored: ['**/ml/**'] } },
})
