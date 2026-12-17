import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import fs from 'node:fs'

function localDiskStoragePlugin(): Plugin {
  const storageDir = path.resolve(__dirname, './storage')
  const projectsDir = path.resolve(storageDir, 'projects')
  const workspaceFile = path.resolve(storageDir, 'workspace.json')

  // Ensure storage directory exists
  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true })
  }
  if (!fs.existsSync(projectsDir)) {
    fs.mkdirSync(projectsDir, { recursive: true })
  }

  return {
    name: 'local-disk-storage-plugin',
    configureServer(server) {
      server.middlewares.use('/api/storage/workspace', (req, res) => {
        if (req.method === 'GET') {
          if (fs.existsSync(workspaceFile)) {
            try {
              const data = fs.readFileSync(workspaceFile, 'utf-8')
              res.setHeader('Content-Type', 'application/json')
              res.statusCode = 200
              res.end(data)
              return
            } catch (err) {
              console.error('[Storage Plugin] Error leyendo workspace.json:', err)
            }
          }
          res.setHeader('Content-Type', 'application/json')
          res.statusCode = 404
          res.end(JSON.stringify({ found: false }))
          return
        }

        if (req.method === 'POST') {
          let body = ''
          req.on('data', (chunk) => {
            body += chunk
          })
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body)
              // 1. Guardar archivo maestro de workspace
              fs.writeFileSync(workspaceFile, JSON.stringify(parsed, null, 2), 'utf-8')

              // 2. Guardar archivos individuales por proyecto para fácil inspección / control de versiones
              if (Array.isArray(parsed.projects)) {
                for (const p of parsed.projects) {
                  const safeId = path.basename(String(p.id)).replace(/[^a-zA-Z0-9_-]/g, '_')
                  const pFile = path.resolve(projectsDir, `${safeId}.json`)
                  fs.writeFileSync(pFile, JSON.stringify(p, null, 2), 'utf-8')
                }
              }

              res.setHeader('Content-Type', 'application/json')
              res.statusCode = 200
              res.end(JSON.stringify({ success: true, timestamp: new Date().toISOString() }))
            } catch (err) {
              console.error('[Storage Plugin] Error escribiendo en disco:', err)
              res.statusCode = 500
              res.end(JSON.stringify({ error: String(err) }))
            }
          })
          return
        }

        res.statusCode = 405
        res.end('Method Not Allowed')
      })
    },
  }
}

// Vite config — https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), localDiskStoragePlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 8443,
    strictPort: false,
    watch: {
      ignored: ['**/storage/**', '**/storage/projects/**'],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react/') || id.includes('react-dom/') || id.includes('react-router-dom/')) {
              return 'vendor-react';
            }
            if (id.includes('dexie')) {
              return 'vendor-db';
            }
            if (id.includes('gsap')) {
              return 'vendor-gsap';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
          }
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
})