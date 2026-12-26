import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// Lokal fuehrt der Dev-Server dieselbe Funktion aus wie Vercel (api/chat.ts):
// gleiche Validierung, festes Modell, Schluessel nur serverseitig.
function apiChatDevServer(schluessel: string | undefined): Plugin {
  return {
    name: 'api-chat-dev-server',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        try {
          process.env.OPENROUTER_API_KEY = schluessel
          const modul = await server.ssrLoadModule('/api/chat.ts')

          const teile: Buffer[] = []
          for await (const teil of req) teile.push(teil as Buffer)

          const anfrage = new Request('http://localhost/api/chat', {
            method: req.method,
            headers: { 'Content-Type': 'application/json' },
            body: req.method === 'POST' ? Buffer.concat(teile) : undefined,
          })
          const antwort: Response = await modul.default.fetch(anfrage)

          res.statusCode = antwort.status
          antwort.headers.forEach((wert, name) => res.setHeader(name, wert))
          if (!antwort.body) {
            res.end()
            return
          }
          const reader = antwort.body.getReader()
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            res.write(value)
          }
          res.end()
        } catch {
          res.statusCode = 500
          res.end('Dev-Server-Fehler')
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Alle Variablen aus .env lesen (auch ohne VITE_-Praefix, nur fuer den Dev-Server)
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), apiChatDevServer(env.OPENROUTER_API_KEY)],
  }
})
