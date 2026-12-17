import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_GAME_CONFIG,
  INITIAL_SPAWNS,
  MUTATIONS,
  RARITIES,
  THEME_REGISTRY,
  type EggEntry,
  type EggEra,
  type GameConfigState,
  type HatchLogEntry,
  type PatchNoteEntry,
  type Rarity,
  type RobloxMediaInfo,
  type SpawnEventEntry,
  type ThemeId,
} from './src/shared/eggData.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const KV_FILE_PATH = path.resolve(DATA_DIR, 'egg_data_kv.json');
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface AdminPinRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface PlayerProfileSync {
  userId: string;
  username: string;
  displayName: string;
  ownedEggIds: string[];
  cursedBells: number;
  favoriteEggId?: string;
  updatedAt: string;
}

interface RobloxTelemetryResponse {
  universeId: string | null;
  name: string;
  playing: number | null;
  visits: number | null;
  favoritedCount: number | null;
  updated: string | null;
  fetchedAt: string;
  source: 'roblox-live' | 'cached' | 'unavailable';
  updateDetected: boolean;
  detectedRobloxUpdatedAt: string | null;
  note?: string;
}

interface KvStoreSchema {
  gameConfig: GameConfigState;
  hatches: HatchLogEntry[];
  hatchTotals: Record<string, number>;
  spawns: SpawnEventEntry[];
  adminPinRecord: AdminPinRecord | null;
  profiles: Record<string, PlayerProfileSync>;
  cachedRobloxTelemetry: RobloxTelemetryResponse | null;
  cachedRobloxMedia: RobloxMediaInfo | null;
  lastAutoPollMs: number;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function mergeDefaultEggs(existing: EggEntry[] | undefined): EggEntry[] {
  if (!Array.isArray(existing) || existing.length === 0) {
    return DEFAULT_GAME_CONFIG.eggs;
  }
  const byId = new Map<string, EggEntry>();
  for (const egg of DEFAULT_GAME_CONFIG.eggs) {
    byId.set(egg.id, egg);
  }
  for (const egg of existing) {
    const base = byId.get(egg.id);
    byId.set(egg.id, base ? { ...base, ...egg } : egg);
  }
  return Array.from(byId.values());
}

function loadKvStore(): KvStoreSchema {
  ensureDataDir();
  if (!fs.existsSync(KV_FILE_PATH)) {
    const initial: KvStoreSchema = {
      gameConfig: { ...DEFAULT_GAME_CONFIG, lastSyncedAt: new Date().toISOString() },
      hatches: [],
      hatchTotals: {},
      spawns: INITIAL_SPAWNS,
      adminPinRecord: null,
      profiles: {},
      cachedRobloxTelemetry: null,
      cachedRobloxMedia: null,
      lastAutoPollMs: 0,
    };
    fs.writeFileSync(KV_FILE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }

  try {
    const raw = fs.readFileSync(KV_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<KvStoreSchema>;
    return {
      gameConfig: {
        ...DEFAULT_GAME_CONFIG,
        ...(parsed.gameConfig || {}),
        eggs: mergeDefaultEggs(parsed.gameConfig?.eggs),
        patchNotes:
          Array.isArray(parsed.gameConfig?.patchNotes) &&
          parsed.gameConfig.patchNotes.length > 0
            ? parsed.gameConfig.patchNotes
            : DEFAULT_GAME_CONFIG.patchNotes,
      },
      hatches: Array.isArray(parsed.hatches) ? parsed.hatches : [],
      hatchTotals:
        parsed.hatchTotals && typeof parsed.hatchTotals === 'object'
          ? parsed.hatchTotals
          : {},
      spawns:
        Array.isArray(parsed.spawns) && parsed.spawns.length > 0
          ? parsed.spawns
          : INITIAL_SPAWNS,
      adminPinRecord: parsed.adminPinRecord ?? null,
      profiles:
        parsed.profiles && typeof parsed.profiles === 'object'
          ? parsed.profiles
          : {},
      cachedRobloxTelemetry: parsed.cachedRobloxTelemetry ?? null,
      cachedRobloxMedia: parsed.cachedRobloxMedia ?? null,
      lastAutoPollMs:
        typeof parsed.lastAutoPollMs === 'number' ? parsed.lastAutoPollMs : 0,
    };
  } catch {
    return {
      gameConfig: { ...DEFAULT_GAME_CONFIG, lastSyncedAt: new Date().toISOString() },
      hatches: [],
      hatchTotals: {},
      spawns: INITIAL_SPAWNS,
      adminPinRecord: null,
      profiles: {},
      cachedRobloxTelemetry: null,
      cachedRobloxMedia: null,
      lastAutoPollMs: 0,
    };
  }
}

function saveKvStore(store: KvStoreSchema): void {
  ensureDataDir();
  fs.writeFileSync(KV_FILE_PATH, JSON.stringify(store, null, 2), 'utf-8');
  void syncToCloudflareKv('game_config', store.gameConfig);
}

async function syncToCloudflareKv(key: string, value: unknown): Promise<void> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const namespaceId = process.env.CLOUDFLARE_KV_NAMESPACE_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();

  if (!accountId || !namespaceId || !apiToken) return;
  if (
    !/^[a-f0-9]{16,64}$/i.test(accountId) ||
    !/^[a-f0-9]{16,64}$/i.test(namespaceId)
  )
    return;

  try {
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces/${namespaceId}/values/${encodeURIComponent(key)}`;
    await fetch(endpoint, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(value),
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // Non-fatal external KV sync failure; local KV store remains authoritative.
  }
}

function hashPinWithSalt(pin: string, salt: string): string {
  return crypto.scryptSync(pin, salt, 64).toString('hex');
}

function verifyPinConstantTime(inputPin: string, envPin: string): boolean {
  const a = crypto.createHash('sha256').update(inputPin).digest();
  const b = crypto.createHash('sha256').update(envPin).digest();
  return crypto.timingSafeEqual(a, b);
}

function issueAdminToken(): string {
  const payload = {
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 4 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

function verifyAdminToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig, 'utf-8');
  const sigBufB = Buffer.from(expectedSig, 'utf-8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return false;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return (
      payload.role === 'admin' &&
      typeof payload.exp === 'number' &&
      payload.exp > Date.now()
    );
  } catch {
    return false;
  }
}

async function fetchJsonWithTimeout(url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      'User-Agent': 'EggPulse-Tracker/1.0',
      ...(init?.headers || {}),
    },
    signal: AbortSignal.timeout(5500),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

async function discoverStealAnEggUniverseId(): Promise<string | null> {
  try {
    const exploreData = (await fetchJsonWithTimeout(
      'https://apis.roblox.com/explore-api/v1/get-sort-content?sessionId=eggpulse&sortId=top-trending&gameSetTargetId=0'
    )) as { games?: Array<{ name?: string; universeId?: number }> };
    const found = exploreData?.games?.find((g) =>
      g.name?.toLowerCase().includes('steal an egg')
    );
    if (found?.universeId) return String(found.universeId);
  } catch {
    // Fallback below
  }

  try {
    const omni = (await fetchJsonWithTimeout(
      'https://apis.roblox.com/search-api/omni-search?searchQuery=Steal%20an%20Egg&sessionId=eggpulse&pageType=all'
    )) as {
      searchResults?: Array<{
        contents?: Array<{ name?: string; universeId?: number }>;
      }>;
    };
    for (const group of omni?.searchResults || []) {
      const match = group.contents?.find((c) =>
        c.name?.toLowerCase().includes('steal an egg')
      );
      if (match?.universeId) return String(match.universeId);
    }
  } catch {
    // Unable to auto-discover
  }

  return null;
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function sanitizeSafeHttpsUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 400);
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function isValidThemeId(val: unknown): val is ThemeId {
  return (
    typeof val === 'string' &&
    Object.prototype.hasOwnProperty.call(THEME_REGISTRY, val)
  );
}

function isValidRarity(val: unknown): val is Rarity {
  return typeof val === 'string' && (RARITIES as readonly string[]).includes(val);
}

function inferThemeFromRobloxMetadata(
  name: string,
  description: string,
  fallback: ThemeId
): ThemeId {
  const combined = `${name} ${description}`.toLowerCase();
  if (combined.includes('trading') || combined.includes('bazaar') || combined.includes('market')) {
    return 'trading-update';
  }
  if (combined.includes('halloween') || combined.includes('pumpkin') || combined.includes('spooky')) {
    return 'halloween-event';
  }
  if (combined.includes('christmas') || combined.includes('winter') || combined.includes('xmas') || combined.includes('krampus')) {
    return 'christmas-world';
  }
  return fallback;
}

async function resolveUniverseId(kv: KvStoreSchema): Promise<string> {
  let universeId =
    sanitizeText(process.env.ROBLOX_UNIVERSE_ID, 24).replace(/[^\d]/g, '') ||
    sanitizeText(kv.gameConfig.robloxUniverseId, 24).replace(/[^\d]/g, '');

  if (!universeId) {
    const discovered = await discoverStealAnEggUniverseId();
    if (discovered && /^\d+$/.test(discovered)) {
      universeId = discovered;
      kv.gameConfig.robloxUniverseId = discovered;
      saveKvStore(kv);
    }
  }
  return universeId;
}

async function fetchRobloxMediaForUniverse(
  kv: KvStoreSchema,
  universeId: string
): Promise<RobloxMediaInfo> {
  const nowIso = new Date().toISOString();

  if (!universeId || !/^\d+$/.test(universeId)) {
    return (
      kv.cachedRobloxMedia || {
        universeId: null,
        iconUrl: null,
        bannerUrls: [],
        fetchedAt: nowIso,
        source: 'unavailable',
      }
    );
  }

  try {
    const [iconsRes, bannersRes] = await Promise.all([
      fetchJsonWithTimeout(
        `https://thumbnails.roblox.com/v1/games/icons?universeIds=${encodeURIComponent(universeId)}&size=512x512&format=Png&isCircular=false`
      ) as Promise<{ data?: Array<{ state?: string; imageUrl?: string }> }>,
      fetchJsonWithTimeout(
        `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${encodeURIComponent(universeId)}&countPerUniverse=5&defaults=true&size=768x432&format=Png&isCircular=false`
      ) as Promise<{
        data?: Array<{
          thumbnails?: Array<{ state?: string; imageUrl?: string }>;
        }>;
      }>,
    ]);

    const iconUrl =
      iconsRes?.data?.[0]?.state === 'Completed' && iconsRes?.data?.[0]?.imageUrl
        ? iconsRes.data[0].imageUrl
        : null;

    const bannerUrls =
      bannersRes?.data?.[0]?.thumbnails
        ?.filter((t) => t.state === 'Completed' && typeof t.imageUrl === 'string')
        .map((t) => t.imageUrl as string) || [];

    const media: RobloxMediaInfo = {
      universeId,
      iconUrl,
      bannerUrls,
      fetchedAt: nowIso,
      source: iconUrl || bannerUrls.length > 0 ? 'roblox-live' : 'unavailable',
    };

    kv.cachedRobloxMedia = media;
    saveKvStore(kv);
    return media;
  } catch {
    if (kv.cachedRobloxMedia) {
      return {
        ...kv.cachedRobloxMedia,
        source: 'cached',
        fetchedAt: nowIso,
      };
    }
    return {
      universeId,
      iconUrl: null,
      bannerUrls: [],
      fetchedAt: nowIso,
      source: 'unavailable',
    };
  }
}

async function pollAndAutoRebuildRoblox(
  kv: KvStoreSchema,
  force = false
): Promise<RobloxTelemetryResponse> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (!force && kv.cachedRobloxTelemetry && nowMs - kv.lastAutoPollMs < 25_000) {
    return kv.cachedRobloxTelemetry;
  }

  kv.lastAutoPollMs = nowMs;
  const universeId = await resolveUniverseId(kv);

  if (universeId && /^\d+$/.test(universeId)) {
    try {
      const gameJson = (await fetchJsonWithTimeout(
        `https://games.roblox.com/v1/games?universeIds=${encodeURIComponent(universeId)}`
      )) as {
        data?: Array<{
          id?: number;
          name?: string;
          description?: string;
          playing?: number;
          visits?: number;
          favoritedCount?: number;
          updated?: string;
        }>;
      };

      const game = gameJson?.data?.[0];
      if (game) {
        const remoteUpdated = typeof game.updated === 'string' ? game.updated : null;
        let updateDetected = kv.gameConfig.updateDetected;
        let detectedAt = kv.gameConfig.detectedRobloxUpdatedAt;

        if (remoteUpdated) {
          if (!kv.gameConfig.lastKnownRobloxUpdated) {
            kv.gameConfig.lastKnownRobloxUpdated = remoteUpdated;
          } else if (
            Date.parse(remoteUpdated) >
            Date.parse(kv.gameConfig.lastKnownRobloxUpdated)
          ) {
            // Zero-Touch Auto-Rebuild on New Roblox Update
            updateDetected = true;
            detectedAt = remoteUpdated;

            const nextTheme = inferThemeFromRobloxMetadata(
              game.name || '',
              game.description || '',
              kv.gameConfig.activeThemeId
            );

            const formattedDate = new Date(remoteUpdated).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            });

            kv.gameConfig.activeThemeId = nextTheme;
            kv.gameConfig.updateDetected = true;
            kv.gameConfig.detectedRobloxUpdatedAt = remoteUpdated;
            kv.gameConfig.lastKnownRobloxUpdated = remoteUpdated;
            kv.gameConfig.updateVersion = `Auto-Sync · ${formattedDate}`;
            kv.gameConfig.updateTitle = THEME_REGISTRY[nextTheme].name;

            const autoPatch: PatchNoteEntry = {
              id: `auto-patch-${Date.now()}`,
              version: `New Update Detected (${formattedDate})`,
              title: `${game.name || 'Steal an Egg'} Live Sync`,
              publishedAt: remoteUpdated,
              themeId: nextTheme,
              highlights: [
                `Detected new Roblox game update timestamp (${new Date(remoteUpdated).toUTCString()}).`,
                `Automatically switched active portal theme to ${THEME_REGISTRY[nextTheme].name} and refreshed official Roblox media assets.`,
              ],
            };
            kv.gameConfig.patchNotes = [autoPatch, ...kv.gameConfig.patchNotes].slice(
              0,
              15
            );

            // Append system-level notice to the live spawn radar
            const updateSpawnBanner: SpawnEventEntry = {
              id: `sys-upd-${Date.now()}`,
              eggId: kv.gameConfig.featuredMilestoneEggId || 'milestone-frosted-sovereign',
              eggName: 'New Update Detected',
              rarity: 'Divine',
              mutationName: 'Frosted Cursed',
              multiplier: 5,
              modifiedIncomePerSec: 27_000_000_000,
              biome: THEME_REGISTRY[nextTheme].featuredBiome,
              spawnLocation: 'Roblox Live Update Sync',
              serverLabel: `Build ${formattedDate}`,
              timestamp: nowIso,
              source: 'live',
            };
            kv.spawns = [updateSpawnBanner, ...kv.spawns].slice(0, 400);

            // Refresh official Roblox thumbnails automatically
            void fetchRobloxMediaForUniverse(kv, universeId);
          }
        }

        const payload: RobloxTelemetryResponse = {
          universeId,
          name: game.name || 'Steal an Egg',
          playing: typeof game.playing === 'number' ? game.playing : null,
          visits: typeof game.visits === 'number' ? game.visits : null,
          favoritedCount:
            typeof game.favoritedCount === 'number' ? game.favoritedCount : null,
          updated: remoteUpdated,
          fetchedAt: nowIso,
          source: 'roblox-live',
          updateDetected,
          detectedRobloxUpdatedAt: detectedAt,
        };

        kv.cachedRobloxTelemetry = payload;
        kv.gameConfig.lastSyncedAt = nowIso;
        saveKvStore(kv);
        return payload;
      }
    } catch {
      // Fall through to cached/unavailable fallback
    }
  }

  if (kv.cachedRobloxTelemetry) {
    return {
      ...kv.cachedRobloxTelemetry,
      source: 'cached',
      fetchedAt: nowIso,
      note: 'Showing last synced Roblox snapshot.',
    };
  }

  return {
    universeId: universeId || null,
    name: 'Steal an Egg',
    playing: null,
    visits: null,
    favoritedCount: null,
    updated: kv.gameConfig.lastKnownRobloxUpdated,
    fetchedAt: nowIso,
    source: 'unavailable',
    updateDetected: kv.gameConfig.updateDetected,
    detectedRobloxUpdatedAt: kv.gameConfig.detectedRobloxUpdatedAt,
    note: 'Set ROBLOX_UNIVERSE_ID in Settings or Admin Update to enable live Roblox polling.',
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  const kv = loadKvStore();

  // Primary game configuration & KV state endpoint (auto-polls Roblox for zero-touch updates)
  app.get('/api/game-data', async (req, res) => {
    const force = req.query.force === '1';
    const telemetry = await pollAndAutoRebuildRoblox(kv, force);
    res.json({
      config: kv.gameConfig,
      recentHatches: kv.hatches.slice(0, 25),
      hatchTotals: kv.hatchTotals,
      telemetry,
      media: kv.cachedRobloxMedia,
      kvMode:
        process.env.CLOUDFLARE_ACCOUNT_ID &&
        process.env.CLOUDFLARE_KV_NAMESPACE_ID &&
        process.env.CLOUDFLARE_API_TOKEN
          ? 'cloudflare-kv+local'
          : 'local-kv',
    });
  });

  // Official Roblox Thumbnails Proxy (/api/roblox-media)
  app.get('/api/roblox-media', async (req, res) => {
    const queryUniverse = sanitizeText(req.query.universeId, 24).replace(/[^\d]/g, '');
    const universeId = queryUniverse || (await resolveUniverseId(kv));
    const media = await fetchRobloxMediaForUniverse(kv, universeId);
    res.json(media);
  });

  // Live Roblox Games API Telemetry
  app.get('/api/roblox/telemetry', async (_req, res) => {
    const telemetry = await pollAndAutoRebuildRoblox(kv, true);
    res.json(telemetry);
  });

  // Roblox User & Avatar Headshot Lookup
  app.get('/api/roblox/profile', async (req, res) => {
    const rawQuery = sanitizeText(req.query.query, 32);
    if (!rawQuery) {
      return res
        .status(400)
        .json({ error: 'Enter a Roblox username or numeric User ID.' });
    }

    const isNumericId = /^\d{1,15}$/.test(rawQuery);
    const isValidUsername = /^[a-zA-Z0-9_]{3,20}$/.test(rawQuery);

    if (!isNumericId && !isValidUsername) {
      return res.status(400).json({
        error:
          'Roblox usernames must be 3–20 letters, numbers, or underscores (or a numeric User ID).',
      });
    }

    try {
      let userId: number | null = isNumericId ? Number(rawQuery) : null;

      if (!userId) {
        const lookup = (await fetchJsonWithTimeout(
          'https://users.roblox.com/v1/usernames/users',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              usernames: [rawQuery],
              excludeBannedUsers: false,
            }),
          }
        )) as { data?: Array<{ id?: number }> };

        userId = lookup?.data?.[0]?.id ?? null;
      }

      if (!userId) {
        return res
          .status(404)
          .json({ error: `No Roblox account found for "${rawQuery}".` });
      }

      const [userDetail, thumbDetail] = await Promise.all([
        fetchJsonWithTimeout(`https://users.roblox.com/v1/users/${userId}`) as Promise<{
          id: number;
          name: string;
          displayName: string;
          description?: string;
          created?: string;
          isBanned?: boolean;
          hasVerifiedBadge?: boolean;
        }>,
        fetchJsonWithTimeout(
          `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=420x420&format=Png&isCircular=false`
        ) as Promise<{
          data?: Array<{ state?: string; imageUrl?: string }>;
        }>,
      ]);

      const avatarUrl =
        thumbDetail?.data?.[0]?.state === 'Completed' &&
        thumbDetail?.data?.[0]?.imageUrl
          ? thumbDetail.data[0].imageUrl
          : null;

      return res.json({
        id: userDetail.id,
        name: userDetail.name,
        displayName: userDetail.displayName,
        description: sanitizeText(userDetail.description || '', 220),
        created: userDetail.created || null,
        isBanned: Boolean(userDetail.isBanned),
        hasVerifiedBadge: Boolean(userDetail.hasVerifiedBadge),
        avatarUrl,
      });
    } catch {
      return res.status(502).json({
        error: 'Unable to reach Roblox Users API right now. Please try again shortly.',
      });
    }
  });

  // Live Spawn Notifier & Past Spawn History Radar
  app.get('/api/spawns', (req, res) => {
    const daysRaw = Number(req.query.days);
    const days =
      Number.isFinite(daysRaw) && daysRaw > 0 ? Math.min(daysRaw, 365) : null;
    const raritiesRaw = sanitizeText(req.query.rarities, 120);
    const rarityFilter = raritiesRaw
      ? new Set(
          raritiesRaw
            .split(',')
            .map((r) => r.trim())
            .filter((r) => isValidRarity(r))
        )
      : null;

    const cutoffMs = days ? Date.now() - days * 86_400_000 : 0;

    const filtered = kv.spawns.filter((sp) => {
      if (days && Date.parse(sp.timestamp) < cutoffMs) return false;
      if (rarityFilter && rarityFilter.size > 0 && !rarityFilter.has(sp.rarity)) {
        return false;
      }
      return true;
    });

    res.json({
      spawns: filtered,
      totalCount: filtered.length,
    });
  });

  app.post('/api/spawns', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const eggIdInput = sanitizeText(body?.eggId, 80);
    const eggNameInput = sanitizeText(body?.eggName, 60);

    const matchedEgg =
      kv.gameConfig.eggs.find((e) => e.id === eggIdInput) ||
      kv.gameConfig.eggs.find(
        (e) => e.name.toLowerCase() === eggNameInput.toLowerCase()
      );

    if (!matchedEgg) {
      return res
        .status(400)
        .json({ error: 'Spawn eggId or eggName not found in the active index.' });
    }

    const mutationInput = sanitizeText(body?.mutationName, 32) || 'Normal';
    const matchedMutation =
      MUTATIONS.find(
        (m) => m.name.toLowerCase() === mutationInput.toLowerCase()
      ) || MUTATIONS[0];

    const multiplier =
      typeof body?.multiplier === 'number' &&
      Number.isFinite(body.multiplier) &&
      body.multiplier > 0
        ? Math.min(body.multiplier, 100)
        : matchedMutation.multiplier;

    const modifiedIncomePerSec =
      typeof body?.modifiedIncomePerSec === 'number' &&
      Number.isFinite(body.modifiedIncomePerSec) &&
      body.modifiedIncomePerSec > 0
        ? Math.min(body.modifiedIncomePerSec, 1e16)
        : matchedEgg.incomePerSec * multiplier;

    const spawnLocation =
      sanitizeText(body?.spawnLocation, 64) ||
      matchedEgg.sourceLabel ||
      `${matchedEgg.biome} Pedestal`;
    const serverLabel = sanitizeText(body?.serverLabel, 32) || 'Live Server';
    const source = body?.source === 'webhook' ? 'webhook' : 'live';

    const entry: SpawnEventEntry = {
      id: `spn-${crypto.randomUUID()}`,
      eggId: matchedEgg.id,
      eggName: matchedEgg.name,
      rarity: matchedEgg.rarity,
      mutationName: matchedMutation.name,
      multiplier,
      modifiedIncomePerSec,
      biome: sanitizeText(body?.biome, 48) || matchedEgg.biome,
      spawnLocation,
      serverLabel,
      timestamp: new Date().toISOString(),
      source,
    };

    kv.spawns = [entry, ...kv.spawns].slice(0, 400);
    saveKvStore(kv);

    return res.status(201).json({
      entry,
      spawns: kv.spawns,
    });
  });

  // Live Hatch / Steal Tracker
  app.get('/api/hatches', (_req, res) => {
    res.json({
      hatches: kv.hatches.slice(0, 40),
      totals: kv.hatchTotals,
    });
  });

  const handleLogHatch = (req: express.Request, res: express.Response) => {
    const body = req.body as Record<string, unknown>;
    const eggId = sanitizeText(body?.eggId, 80);
    const actionType = body?.actionType === 'Stolen' ? 'Stolen' : 'Hatched';
    const mutationName = sanitizeText(body?.mutationName, 32) || 'Normal';
    const playerName = sanitizeText(body?.playerName, 32) || 'Anonymous Collector';

    const matchedEgg = kv.gameConfig.eggs.find((e) => e.id === eggId);
    if (!matchedEgg) {
      return res
        .status(400)
        .json({ error: 'Selected egg was not found in the active index.' });
    }

    const customIncome =
      typeof body?.incomePerSec === 'number' &&
      Number.isFinite(body.incomePerSec) &&
      body.incomePerSec > 0
        ? Math.min(body.incomePerSec, 1e15)
        : matchedEgg.incomePerSec;

    const entry: HatchLogEntry = {
      id: crypto.randomUUID(),
      eggId: matchedEgg.id,
      eggName: matchedEgg.name,
      rarity: matchedEgg.rarity,
      biome: matchedEgg.biome,
      actionType,
      mutationName,
      incomePerSec: customIncome,
      playerName,
      timestamp: new Date().toISOString(),
    };

    kv.hatches = [entry, ...kv.hatches].slice(0, 100);
    kv.hatchTotals[matchedEgg.id] = (kv.hatchTotals[matchedEgg.id] || 0) + 1;
    saveKvStore(kv);

    return res.status(201).json({
      entry,
      recentHatches: kv.hatches.slice(0, 25),
      hatchTotals: kv.hatchTotals,
    });
  };

  app.post('/api/hatches', handleLogHatch);
  app.post('/api/hatches/webhook', handleLogHatch);

  // Player Profile KV Sync
  app.get('/api/profile/:userId', (req, res) => {
    const userId = sanitizeText(req.params.userId, 24);
    if (!/^\d+$/.test(userId)) {
      return res.status(400).json({ error: 'Invalid numeric Roblox userId.' });
    }
    const profile = kv.profiles[userId] || null;
    return res.json({ profile });
  });

  app.post('/api/profile/sync', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const userId = sanitizeText(body?.userId, 24);
    if (!/^\d+$/.test(userId)) {
      return res.status(400).json({ error: 'Invalid numeric Roblox userId.' });
    }

    const ownedEggIds = Array.isArray(body?.ownedEggIds)
      ? body.ownedEggIds
          .filter((id): id is string => typeof id === 'string')
          .map((id) => sanitizeText(id, 80))
          .slice(0, 250)
      : [];

    const cursedBells =
      typeof body?.cursedBells === 'number' && Number.isFinite(body.cursedBells)
        ? Math.max(0, Math.min(Math.round(body.cursedBells), 100_000_000))
        : 0;

    const synced: PlayerProfileSync = {
      userId,
      username: sanitizeText(body?.username, 32) || 'Player',
      displayName: sanitizeText(body?.displayName, 40) || 'Player',
      ownedEggIds,
      cursedBells,
      favoriteEggId: sanitizeText(body?.favoriteEggId, 80) || undefined,
      updatedAt: new Date().toISOString(),
    };

    kv.profiles[userId] = synced;
    saveKvStore(kv);
    void syncToCloudflareKv(`profile:${userId}`, synced);

    return res.json({ profile: synced });
  });

  // Admin PIN Status & First-Run Bootstrap
  app.get('/api/admin/status', (_req, res) => {
    const hasEnvPin = Boolean(
      process.env.ADMIN_PIN && process.env.ADMIN_PIN.trim().length > 0
    );
    const hasClaimedPin = Boolean(kv.adminPinRecord);
    res.json({
      pinConfigured: hasEnvPin || hasClaimedPin,
      hasEnvPin,
      hasClaimedPin,
    });
  });

  app.post('/api/admin/claim-pin', (req, res) => {
    const envPin = process.env.ADMIN_PIN?.trim() || '';
    if (envPin.length > 0 || kv.adminPinRecord) {
      return res.status(409).json({
        error: 'An admin creator PIN is already configured on the server.',
      });
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (pin.length < 4 || pin.length > 64) {
      return res
        .status(400)
        .json({ error: 'Creator PIN must be between 4 and 64 characters.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPinWithSalt(pin, salt);
    kv.adminPinRecord = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    saveKvStore(kv);

    return res.json({
      token: issueAdminToken(),
      pinConfigured: true,
    });
  });

  app.post('/api/admin/verify-pin', (req, res) => {
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!pin) {
      return res.status(400).json({ error: 'Please enter the creator PIN.' });
    }

    const envPin = process.env.ADMIN_PIN?.trim() || '';
    if (envPin.length > 0) {
      if (!verifyPinConstantTime(pin, envPin)) {
        return res.status(401).json({ error: 'Invalid creator PIN.' });
      }
      return res.json({ token: issueAdminToken() });
    }

    if (!kv.adminPinRecord) {
      return res.status(409).json({ error: 'No creator PIN has been set up yet.' });
    }

    const computed = hashPinWithSalt(pin, kv.adminPinRecord.salt);
    const a = Buffer.from(computed, 'hex');
    const b = Buffer.from(kv.adminPinRecord.hash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({ error: 'Invalid creator PIN.' });
    }

    return res.json({ token: issueAdminToken() });
  });

  // Protected Admin Auto-Rebuild & Patch Endpoint
  app.post('/api/admin/update-patch', async (req, res) => {
    if (!verifyAdminToken(req.headers.authorization)) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: valid creator PIN session required.' });
    }

    const body = req.body as Record<string, unknown>;

    if (body?.action === 'reset-default') {
      kv.gameConfig = {
        ...DEFAULT_GAME_CONFIG,
        lastSyncedAt: new Date().toISOString(),
      };
      saveKvStore(kv);
      return res.json({ config: kv.gameConfig });
    }

    const nextThemeId = isValidThemeId(body?.activeThemeId)
      ? body.activeThemeId
      : kv.gameConfig.activeThemeId;

    const updateVersion =
      sanitizeText(body?.updateVersion, 40) || kv.gameConfig.updateVersion;
    const updateTitle =
      sanitizeText(body?.updateTitle, 80) || kv.gameConfig.updateTitle;
    const countdownTitle =
      sanitizeText(body?.countdownTitle, 80) || kv.gameConfig.countdownTitle;

    let countdownTargetIso = kv.gameConfig.countdownTargetIso;
    if (
      typeof body?.countdownTargetIso === 'string' &&
      body.countdownTargetIso.trim()
    ) {
      const parsedDate = Date.parse(body.countdownTargetIso.trim());
      if (!Number.isNaN(parsedDate)) {
        countdownTargetIso = new Date(parsedDate).toISOString();
      }
    }

    const robloxUniverseId =
      typeof body?.robloxUniverseId === 'string'
        ? sanitizeText(body.robloxUniverseId, 24).replace(/[^\d]/g, '')
        : kv.gameConfig.robloxUniverseId;

    let updatedEggs = [...kv.gameConfig.eggs];
    if (Array.isArray(body?.newEggs)) {
      for (const rawEgg of body.newEggs.slice(0, 50)) {
        if (!rawEgg || typeof rawEgg !== 'object') continue;
        const item = rawEgg as Record<string, unknown>;
        const name = sanitizeText(item.name, 60);
        const biome = sanitizeText(item.biome, 50);
        const rarity = isValidRarity(item.rarity) ? item.rarity : null;
        const incomePerSec =
          typeof item.incomePerSec === 'number' &&
          Number.isFinite(item.incomePerSec) &&
          item.incomePerSec >= 0
            ? item.incomePerSec
            : null;

        if (!name || !biome || !rarity || incomePerSec === null) continue;

        const oddsPercent =
          typeof item.oddsPercent === 'number' && Number.isFinite(item.oddsPercent)
            ? Math.max(0, Math.min(100, item.oddsPercent))
            : null;

        const eraRaw = sanitizeText(item.era, 30);
        const era: EggEra =
          eraRaw === 'Update 17 Christmas' ||
          eraRaw === 'Event / Limited' ||
          eraRaw === 'Classic Biomes'
            ? eraRaw
            : nextThemeId === 'christmas-world'
              ? 'Update 17 Christmas'
              : nextThemeId === 'halloween-event'
                ? 'Event / Limited'
                : 'Classic Biomes';

        const id =
          sanitizeText(item.id, 80) ||
          `patch-${biome.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')}`;

        const assetId = sanitizeText(item.assetId, 24).replace(/[^\d]/g, '') || undefined;
        const imageUrl = sanitizeSafeHttpsUrl(item.imageUrl);

        const entry: EggEntry = {
          id,
          name,
          rarity,
          incomePerSec,
          oddsPercent,
          oddsLabel: sanitizeText(item.oddsLabel, 40) || undefined,
          biome,
          era,
          sourceLabel: sanitizeText(item.sourceLabel, 40) || updateVersion,
          isFeatured: true,
          updateTag: updateVersion,
          assetId,
          imageUrl,
          description: sanitizeText(item.description, 160) || undefined,
        };

        const existingIndex = updatedEggs.findIndex(
          (e) =>
            e.id === id ||
            (e.name.toLowerCase() === name.toLowerCase() && e.biome === biome)
        );
        if (existingIndex >= 0) {
          updatedEggs[existingIndex] = { ...updatedEggs[existingIndex], ...entry };
        } else {
          updatedEggs = [entry, ...updatedEggs];
        }
      }
    }

    let updatedPatchNotes = [...kv.gameConfig.patchNotes];
    const patchHighlightsRaw = Array.isArray(body?.highlights)
      ? body.highlights
          .filter((h): h is string => typeof h === 'string')
          .map((h) => sanitizeText(h, 240))
          .filter(Boolean)
      : [];

    if (patchHighlightsRaw.length > 0) {
      const patchEntry: PatchNoteEntry = {
        id: `patch-${Date.now()}`,
        version: updateVersion,
        title: updateTitle,
        publishedAt: new Date().toISOString(),
        themeId: nextThemeId,
        highlights: patchHighlightsRaw.slice(0, 12),
      };
      updatedPatchNotes = [patchEntry, ...updatedPatchNotes].slice(0, 15);
    }

    kv.gameConfig = {
      ...kv.gameConfig,
      activeThemeId: nextThemeId,
      updateVersion,
      updateTitle,
      countdownTitle,
      countdownTargetIso,
      robloxUniverseId,
      updateDetected: false,
      lastKnownRobloxUpdated:
        kv.gameConfig.detectedRobloxUpdatedAt ||
        kv.gameConfig.lastKnownRobloxUpdated,
      lastSyncedAt: new Date().toISOString(),
      eggs: updatedEggs,
      patchNotes: updatedPatchNotes,
    };

    saveKvStore(kv);

    // Refresh official Roblox thumbnails if universeId updated
    let media = kv.cachedRobloxMedia;
    if (robloxUniverseId) {
      media = await fetchRobloxMediaForUniverse(kv, robloxUniverseId);
    }

    return res.json({ config: kv.gameConfig, media });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EggPulse server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EggPulse server:', err);
  process.exit(1);
});
