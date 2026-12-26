import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Alle Variablen aus .env lesen (auch ohne VITE_-Praefix, nur fuer den Dev-Server)
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    server: {
      // Lokal ersetzt dieser Proxy die Vercel-Funktion api/chat.ts:
      // /api/chat -> OpenRouter, der Schluessel wird serverseitig angehaengt.
      proxy: {
        '/api/chat': {
          target: 'https://openrouter.ai',
          changeOrigin: true,
          rewrite: () => '/api/v1/chat/completions',
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.setHeader('Authorization', `Bearer ${env.OPENROUTER_API_KEY ?? ''}`)
            })
          },
        },
      },
    },
  }
})
