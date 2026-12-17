import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { runFullSync } from './worker/syncEngine.ts';
import type { SiteDataSnapshot } from './worker/types.ts';

function cloudflareDevPreviewPlugin(): Plugin {
  let memorySnapshot: SiteDataSnapshot | null = null;
  let lastFetchMs = 0;

  return {
    name: 'cloudflare-kv-dev-preview',
    configureServer(server) {
      server.middlewares.use('/api/site-data', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed. Data is read-only.' }));
          return;
        }

        const now = Date.now();
        if (!memorySnapshot || now - lastFetchMs > 60_000) {
          lastFetchMs = now;
          memorySnapshot = await runFullSync(
            {
              ROBLOX_UNIVERSE_ID: process.env.ROBLOX_UNIVERSE_ID,
              ROBLOX_API_KEY: process.env.ROBLOX_API_KEY,
              YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY,
            },
            memorySnapshot
          );
        }

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(memorySnapshot));
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      cloudflareDevPreviewPlugin(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
