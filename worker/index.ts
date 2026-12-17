import { runFullSync, type SyncEnvConfig } from './syncEngine.ts';
import type { SiteDataSnapshot } from './types.ts';

interface KVNamespace {
  get<T = unknown>(key: string, type: 'json'): Promise<T | null>;
  put(key: string, value: string): Promise<void>;
}

interface Fetcher {
  fetch(request: Request): Promise<Response>;
}

interface ScheduledController {
  cron: string;
  scheduledTime: number;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

export interface Env extends SyncEnvConfig {
  EGG_DATA_KV: KVNamespace;
  ASSETS: Fetcher;
}

const KV_KEY = 'site_data_v1';

async function syncAndSaveToKv(env: Env): Promise<SiteDataSnapshot> {
  const existing = await env.EGG_DATA_KV.get<SiteDataSnapshot>(KV_KEY, 'json');
  const next = await runFullSync(env, existing);
  await env.EGG_DATA_KV.put(KV_KEY, JSON.stringify(next));
  return next;
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    // Read-only API endpoint backed by Cloudflare KV (no public write endpoints)
    if (url.pathname === '/api/site-data') {
      if (request.method !== 'GET') {
        return new Response(
          JSON.stringify({ error: 'Method not allowed. Data is read-only.' }),
          {
            status: 405,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      let snapshot = await env.EGG_DATA_KV.get<SiteDataSnapshot>(KV_KEY, 'json');
      if (!snapshot) {
        // First-ever request before first 5-minute Cron run: populate KV immediately
        snapshot = await syncAndSaveToKv(env);
      } else {
        const lastAttempt = Date.parse(snapshot.sync.lastAttemptedAt || '');
        const staleMs = 5 * 60 * 1000;
        if (Number.isNaN(lastAttempt) || Date.now() - lastAttempt > staleMs) {
          ctx.waitUntil(syncAndSaveToKv(env));
        }
      }

      return new Response(JSON.stringify(snapshot), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    if (url.pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Serve static frontend assets from ./dist via Workers Static Assets
    return env.ASSETS.fetch(request);
  },

  // Automatic Cloudflare Cron Trigger (every 5 minutes)
  async scheduled(
    _controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext
  ): Promise<void> {
    ctx.waitUntil(syncAndSaveToKv(env));
  },
};
