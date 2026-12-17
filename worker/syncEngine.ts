import type {
  AdminAbuseLogEntry,
  BiomeItem,
  CodeEntry,
  EventItem,
  EventScheduleSpec,
  LiveEventEggRef,
  LiveEventEntry,
  MutationItem,
  PetEggItem,
  RobloxGameInfo,
  SiteDataSnapshot,
  UpdateNoteItem,
  YouTubeFeedSection,
  YouTubeVideoEntry,
} from './types.ts';

const DEFAULT_UNIVERSE_ID = '10563114921';
const WIKI_API = 'https://stealanegg.fandom.com/api.php';
const WIKI_BASE = 'https://stealanegg.fandom.com/wiki/';
const YOUTUBE_CHECK_INTERVAL_MINUTES = 30;
const YOUTUBE_MIN_INTERVAL_MS = 29 * 60 * 1000;

const SHARED_EGG_OVERRIDES: Record<string, string> = {
  'Rift Eye': 'Riftborn Egg.png',
  Voidmaw: 'Riftborn Egg.png',
  Ventinal: 'Riftborn Egg.png',
  Wendigo: 'Riftborn Egg.png',
  'World Eater': 'Riftborn Egg.png',
  'Abyss Overlord': 'Riftborn Egg.png',
  'Void Angler': 'Riftbeasts Egg.png',
  Riftwing: 'Riftbeasts Egg.png',
  Dreadclaw: 'Riftbeasts Egg.png',
  Mawbreaker: 'Riftbeasts Egg.png',
  'Void Serpent': 'Riftbeasts Egg.png',
  Shardling: 'Shattered Rift Egg.png',
  'Shattered Ram': 'Shattered Rift Egg.png',
  Shardwing: 'Shattered Rift Egg.png',
  'Shattered Drake': 'Shattered Rift Egg.png',
  'Shattered Colossus': 'Shattered Rift Egg.png',
  'Toxic Rat': 'Biohazard Egg.png',
  Radcoon: 'Biohazard Egg.png',
  Toucax: 'Biohazard Egg.png',
  Nuceodile: 'Biohazard Egg.png',
  'Nuclear Mantis': 'Biohazard Egg.png',
  'Wheel Hamster': 'Experimental Egg.png',
  'Stacked Turtle': 'Experimental Egg.png',
  'Three Headed Chicken': 'Experimental Egg.png',
  'Eyeball Crab': 'Experimental Egg.png',
  Dreadstinger: 'Experimental Egg.png',
  Frogfly: 'Unstable Egg.png',
  Spiderpig: 'Unstable Egg.png',
  Sharkodile: 'Unstable Egg.png',
  Rhinobear: 'Unstable Egg.png',
  Octophant: 'Unstable Egg.png',
  'Void Dragon': 'Dragon Egg.png',
  'Baby Aurora Dragon': 'Dragon Egg.png',
  'Shadow Dragon': 'Dragon Egg.png',
  'Ember Dragon': 'Dragon Egg.png',
  // Verified from Steal An Egg Fandom Wiki {{Detail}} templates
  'Candy Corn': 'Halloween Dimension Egg.png',
  'Hollow Bat': 'Halloween Dimension Egg.png',
  Scarecrow: 'Halloween Dimension Egg.png',
  'Pumpkin Fiend': 'Halloween Egg.png',
  'Night Fang': 'Halloween Egg.png',
  'Tombstone Bear': 'Halloween Egg.png',
  'Grave Cerberus': 'Halloween Egg.png',
  'Phantom Dragon': 'Halloween Egg.png',
  'Bone Emperor': 'Halloween Egg.png',
};

function sanitizeSafeHttpsUrl(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  try {
    const u = new URL(val.trim());
    if (u.protocol === 'https:') return u.toString();
  } catch {
    return null;
  }
  return null;
}

function toWikiUrl(title: string): string {
  return `${WIKI_BASE}${encodeURIComponent(title.replace(/ /g, '_'))}`;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    });
}

function parseIncomeToNumber(incomeText: string | null): number | null {
  if (!incomeText) return null;
  const match = incomeText.match(/\$\s*([\d,.]+)\s*([KMBT]?)\s*\/s/i);
  if (!match) return null;
  const num = Number(match[1].replace(/,/g, ''));
  if (!Number.isFinite(num)) return null;
  const suffix = (match[2] || '').toUpperCase();
  const mult: Record<string, number> = {
    '': 1,
    K: 1e3,
    M: 1e6,
    B: 1e9,
    T: 1e12,
  };
  return num * (mult[suffix] ?? 1);
}

function stripWikiMarkup(raw: string): string {
  return raw
    .replace(/<templatestyles[^>]*\/?>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[\[File:[^\]]+\]\]/gi, '')
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractFileName(cell: string): string | null {
  const match = cell.match(/\[\[File:([^|\]]+)/i);
  return match ? match[1].trim() : null;
}

function normalizeStem(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .replace(/\.[^.]+$/, '')
    .trim()
    .toLowerCase();
}

function normalizeCompact(raw: string): string {
  return normalizeStem(raw).replace(/[^a-z0-9]/g, '');
}

interface WikiImageCatalog {
  byExact: Map<string, string>;
  byStem: Map<string, string>;
  byCompact: Map<string, string>;
}

function lookupCatalogImage(
  catalog: WikiImageCatalog,
  candidateFileOrName: string | null | undefined
): string | null {
  if (!candidateFileOrName) return null;
  const cleaned = candidateFileOrName.trim().replace(/_/g, ' ').toLowerCase();
  if (!cleaned) return null;

  const exact = catalog.byExact.get(cleaned);
  if (exact) return exact;

  const stem = normalizeStem(cleaned);
  const byStem = catalog.byStem.get(stem);
  if (byStem) return byStem;

  const compact = normalizeCompact(cleaned);
  return catalog.byCompact.get(compact) || null;
}

function resolvePetImageUrl(
  catalog: WikiImageCatalog,
  name: string,
  imageFile: string | null
): string | null {
  if (imageFile) {
    const fromField = lookupCatalogImage(catalog, imageFile);
    if (fromField) return fromField;
  }
  // Exact pet name match (supports .webp/.png/.jpg) without cross-matching variants like Zombified
  return lookupCatalogImage(catalog, name);
}

function resolveEggImageUrl(
  catalog: WikiImageCatalog,
  name: string,
  rarity: string,
  biome: string
): string | null {
  const candidates: string[] = [];

  if (SHARED_EGG_OVERRIDES[name]) {
    candidates.push(SHARED_EGG_OVERRIDES[name]);
  }
  if (rarity === 'Brainrot') {
    candidates.push('Brainrot Egg');
  }
  if (rarity === 'Monster') {
    candidates.push(name.startsWith('Mecha ') ? 'Mecha Egg' : 'Monster Egg');
  }

  candidates.push(`${name} Egg`);

  // Match files where trailing numbers were omitted on the wiki (e.g. Citadel Snail 007 -> Citadel Snail Egg)
  const parts = name.trim().split(/\s+/);
  if (parts.length > 1 && /^\d+$/.test(parts[parts.length - 1])) {
    candidates.push(`${parts.slice(0, -1).join(' ')} Egg`);
  }

  // Shared egg zones (e.g. Luminous Egg, Extinction Egg, Skeletal Egg, Luminous Reroll Egg)
  if (biome && /\begg$/i.test(biome.trim())) {
    candidates.push(biome.trim());
  }

  for (const cand of candidates) {
    const hit = lookupCatalogImage(catalog, cand);
    if (hit) return hit;
  }
  return null;
}

interface RawLuaPetRecord {
  name: string;
  rarity: string;
  biome: string;
  imageFile: string | null;
  incomeText: string | null;
  weight: number | null;
}

function parseLuaPetModule(luaCode: string): RawLuaPetRecord[] {
  const results: RawLuaPetRecord[] = [];
  if (!luaCode) return results;

  const rarityHeaderRegex = /(?:^|\n)[ \t]*([A-Za-z][A-Za-z0-9_]*)[ \t]*=[ \t]*\{/g;
  let headerMatch: RegExpExecArray | null;

  while ((headerMatch = rarityHeaderRegex.exec(luaCode)) !== null) {
    const rarity = headerMatch[1];
    let idx = headerMatch.index + headerMatch[0].length;
    let depth = 1;
    const startBlock = idx;

    while (idx < luaCode.length && depth > 0) {
      const ch = luaCode[idx];
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      idx++;
    }

    const block = luaCode.slice(startBlock, idx - 1);
    const entryRegex = /\["([^"]+)"\]\s*=\s*\{([^}]*)\}/g;
    let entryMatch: RegExpExecArray | null;

    while ((entryMatch = entryRegex.exec(block)) !== null) {
      const name = entryMatch[1].trim();
      const body = entryMatch[2];

      const biomeMatch = body.match(/biome\s*=\s*"([^"]*)"/);
      const imageMatch = body.match(/image\s*=\s*"([^"]*)"/);
      const incomeMatch = body.match(/income\s*=\s*"([^"]*)"/);
      const weightMatch = body.match(/weight\s*=\s*([\d.]+)/);

      results.push({
        name,
        rarity,
        biome: biomeMatch ? biomeMatch[1].trim() : 'Unknown',
        imageFile: imageMatch ? imageMatch[1].trim() : null,
        incomeText: incomeMatch ? incomeMatch[1].trim() : null,
        weight: weightMatch ? Number(weightMatch[1]) : null,
      });
    }

    rarityHeaderRegex.lastIndex = idx;
  }

  return results;
}

function parseDropRatesWikitext(wikitext: string): Map<string, string> {
  const rateMap = new Map<string, string>();
  if (!wikitext) return rateMap;

  // Matches entries like: Chicken = 39.87 or Axolotl (internally named Dream Axolotl) = 4.037816
  const entryRegex = /([A-Za-z0-9'&.\- ]+?)(?:\s*\((?:internally named\s+)?([^)]+)\))?\s*=\s*(\d+(?:\.\d+)?)/g;
  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(wikitext)) !== null) {
    const displayName = match[1].trim();
    const internalName = match[2]?.trim();
    const rawNum = match[3].trim();
    const numVal = Number(rawNum);
    if (!Number.isFinite(numVal) || !displayName || displayName.includes('=')) {
      continue;
    }
    const label = `${rawNum}%`;
    if (!rateMap.has(displayName.toLowerCase())) {
      rateMap.set(displayName.toLowerCase(), label);
    }
    if (internalName && !rateMap.has(internalName.toLowerCase())) {
      rateMap.set(internalName.toLowerCase(), label);
    }
  }
  return rateMap;
}

interface RawBiomeParsed {
  name: string;
  speedRequirement: string | null;
  guardian: string | null;
  description: string | null;
  limitedTime: boolean;
  imageFile: string | null;
}

function parseBiomesWikitext(wikitext: string): RawBiomeParsed[] {
  const results: RawBiomeParsed[] = [];
  if (!wikitext) return results;

  const limitedMarker = wikitext.toLowerCase().indexOf('limited time');
  const tables = wikitext.split(/\{\|/);

  for (const tableChunk of tables) {
    const tablePos = wikitext.indexOf(tableChunk);
    const isLimitedSection = limitedMarker >= 0 && tablePos > limitedMarker;
    const rows = tableChunk.split(/\n\|-\s*\n|\|-\s*\n|\n\|-/);

    for (const row of rows) {
      if (!row.includes('[[')) continue;
      if (row.trim().startsWith('!')) continue;
      const cells = row
        .split(/\s*\|\|\s*|\n\|/)
        .map((c) => c.trim())
        .filter((c, i) => i > 0 || !c.startsWith('class='));

      if (cells.length < 3) continue;
      const imageCell = cells.find((c) => /\[\[File:/i.test(c)) || cells[0];
      const imageIndex = cells.indexOf(imageCell);
      const imageFile = extractFileName(imageCell);

      const nameCell = cells[imageIndex + 1] || '';
      const speedCell = cells[imageIndex + 2] || '';
      const guardianCell = cells[imageIndex + 3] || '';
      const descCell = cells[imageIndex + 4] || '';

      const name = stripWikiMarkup(nameCell);
      if (!name || name === 'Biomes') continue;

      const speedRequirement = stripWikiMarkup(speedCell) || null;
      const guardian = stripWikiMarkup(guardianCell) || null;
      const description = stripWikiMarkup(descCell) || null;

      results.push({
        name,
        speedRequirement,
        guardian,
        description,
        limitedTime: isLimitedSection,
        imageFile,
      });
    }
  }

  return results;
}

interface RawMutationParsed {
  name: string;
  multiplierText: string | null;
  multiplier: number | null;
  description: string | null;
  imageFile: string | null;
}

function parseMutationsWikitext(wikitext: string): RawMutationParsed[] {
  const results: RawMutationParsed[] = [];
  if (!wikitext) return results;

  const rows = wikitext.split(/\n\|-\s*\n|\|-\s*\n|\n\|-/);
  for (const row of rows) {
    if (!row.includes('[[File:')) continue;
    const cleanedRow = row.replace(/^\s*\|\s*/, '');
    const cells = cleanedRow.split(/\s*\|\|\s*/);
    if (cells.length < 3) continue;

    const imageFile = extractFileName(cells[0]);
    const name = stripWikiMarkup(cells[1]);
    const multText = stripWikiMarkup(cells[2]);
    const desc = stripWikiMarkup(cells[3] || '');

    if (!name) continue;
    const multMatch = multText.match(/([\d.]+)/);
    const multiplier = multMatch ? Number(multMatch[1]) : null;

    results.push({
      name,
      multiplierText: multText || null,
      multiplier: multiplier && Number.isFinite(multiplier) ? multiplier : null,
      description: desc || null,
      imageFile,
    });
  }

  return results;
}

async function fetchJson(
  url: string,
  headers?: Record<string, string>
): Promise<unknown> {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'EggPulse-CloudflareWorker/2.1 (CC-BY-SA Reader)',
      ...(headers || {}),
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

async function fetchAllWikiImages(): Promise<WikiImageCatalog> {
  const byExact = new Map<string, string>();
  const byStem = new Map<string, string>();
  const byCompact = new Map<string, string>();

  let aicontinue: string | undefined;
  // Paginate through all uploaded files (typically 2 calls for ~650 wiki images)
  for (let page = 0; page < 4; page++) {
    const contParam = aicontinue
      ? `&aicontinue=${encodeURIComponent(aicontinue)}`
      : '';
    const url = `${WIKI_API}?action=query&list=allimages&ailimit=500&aiprop=url${contParam}&format=json`;
    const data = (await fetchJson(url)) as {
      continue?: { aicontinue?: string };
      query?: {
        allimages?: Array<{ name?: string; url?: string }>;
      };
    };

    for (const img of data.query?.allimages || []) {
      const safeUrl = sanitizeSafeHttpsUrl(img.url);
      if (!img.name || !safeUrl) continue;
      const normalized = img.name.replace(/_/g, ' ').trim().toLowerCase();
      if (!byExact.has(normalized)) byExact.set(normalized, safeUrl);

      const stem = normalizeStem(normalized);
      if (stem && !byStem.has(stem)) byStem.set(stem, safeUrl);

      const compact = normalizeCompact(normalized);
      if (compact && !byCompact.has(compact)) byCompact.set(compact, safeUrl);
    }

    aicontinue = data.continue?.aicontinue;
    if (!aicontinue) break;
  }

  return { byExact, byStem, byCompact };
}

interface RawRobloxVirtualEvent {
  id?: string;
  title?: string;
  displayTitle?: string;
  subtitle?: string;
  displaySubtitle?: string;
  description?: string;
  displayDescription?: string;
  eventTime?: {
    startUtc?: string;
    endUtc?: string;
  };
  eventStatus?: string;
  thumbnails?: Array<{ mediaId?: number; rank?: number }>;
}

function toEggRefs(
  pets: PetEggItem[],
  limit = 12
): LiveEventEggRef[] {
  return pets.slice(0, limit).map((p) => ({
    name: p.name,
    eggName: p.eggName,
    rarity: p.rarity,
    imageUrl: p.eggImageUrl || p.petImageUrl,
    wikiUrl: p.wikiUrl,
  }));
}

function detectRecurringSchedule(
  title: string,
  text: string
): EventScheduleSpec | null {
  const combined = `${title} ${text}`.toLowerCase();
  if (combined.includes('rift')) {
    return {
      kind: 'recurring',
      intervalMinutes: 30,
      offsetMinutes: 0,
      scheduleText:
        'Rift Boss opens every 30 minutes (:00 and :30) · Permanent Rift banner rotates every ~3 hours',
    };
  }
  if (combined.includes('thanksgiving') || combined.includes('turkey rampage')) {
    return {
      kind: 'recurring',
      intervalMinutes: 30,
      offsetMinutes: 15,
      scheduleText: 'Every 30 minutes (:15 and :45 past each hour)',
    };
  }
  if (
    combined.includes('phantom express') ||
    combined.includes('racing event') ||
    combined.includes('dr. scramble')
  ) {
    return {
      kind: 'recurring',
      intervalMinutes: 30,
      offsetMinutes: 0,
      scheduleText: 'Every 30 minutes (:00 and :30 past each hour)',
    };
  }
  return null;
}

function extractCandidateCodesFromText(
  text: string,
  sourceName: string,
  sourceUrl: string | null,
  status: 'Confirmed' | 'Unconfirmed',
  date: string,
  nowIso: string
): CodeEntry[] {
  const found: CodeEntry[] = [];
  if (!text) return found;

  // Match explicit code patterns like `Use code RELEASE100` or `Code: WINTER2026`
  const regex = /(?:use\s+code|redeem\s+code|new\s+code|secret\s+code|code)\s*[:=\-–]?\s*["'`]?([A-Z0-9_#-]{3,24})["'`]?/gi;
  let match: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((match = regex.exec(text)) !== null) {
    const code = match[1].trim();
    if (!code || /^(HERE|BOX|MENU|SHOP|LINK|NOW|NEW|FREE|FOR|THE|YOU)$/i.test(code)) {
      continue;
    }
    const key = code.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    found.push({
      id: `code-${slugify(sourceName)}-${slugify(code)}`,
      code,
      reward: null,
      status,
      sourceName,
      sourceUrl,
      date,
      lastCheckedAt: nowIso,
    });
  }
  return found;
}

export interface SyncEnvConfig {
  ROBLOX_UNIVERSE_ID?: string;
  ROBLOX_API_KEY?: string;
  YOUTUBE_API_KEY?: string;
}

export async function runFullSync(
  env: SyncEnvConfig,
  previous: SiteDataSnapshot | null
): Promise<SiteDataSnapshot> {
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();
  const universeId =
    (env.ROBLOX_UNIVERSE_ID || '').replace(/[^\d]/g, '') || DEFAULT_UNIVERSE_ID;

  const robloxHeaders: Record<string, string> = {};
  if (env.ROBLOX_API_KEY && env.ROBLOX_API_KEY.trim()) {
    robloxHeaders['x-api-key'] = env.ROBLOX_API_KEY.trim();
  }

  let robloxData: RobloxGameInfo = previous?.roblox || {
    universeId,
    rootPlaceId: null,
    name: 'Steal An Egg',
    description: null,
    creatorName: null,
    playing: null,
    visits: null,
    favoritedCount: null,
    maxPlayers: null,
    updatedAt: null,
    iconUrl: null,
    artUrls: [],
  };

  let robloxStatus: 'ok' | 'error' = 'ok';
  let robloxUpdatedChanged = false;
  const errors: string[] = [];
  let robloxCreatorId: number | null = null;
  let robloxGroupShoutText = '';
  let robloxGroupShoutDate: string | null = null;
  let virtualEvents: RawRobloxVirtualEvent[] = [];
  const virtualEventThumbMap = new Map<number, string>();

  // 1. Fetch Live Stats, Art, Virtual Events & Creator Group from Roblox Public APIs
  try {
    const [gamesRes, iconsRes, thumbsRes, virtualEventsRes] = await Promise.all([
      fetchJson(
        `https://games.roblox.com/v1/games?universeIds=${encodeURIComponent(universeId)}`,
        robloxHeaders
      ) as Promise<{
        data?: Array<{
          id?: number;
          rootPlaceId?: number;
          name?: string;
          description?: string;
          creator?: { id?: number; type?: string; name?: string };
          playing?: number;
          visits?: number;
          favoritedCount?: number;
          maxPlayers?: number;
          updated?: string;
        }>;
      }>,
      fetchJson(
        `https://thumbnails.roblox.com/v1/games/icons?universeIds=${encodeURIComponent(universeId)}&size=512x512&format=Png&isCircular=false`
      ) as Promise<{
        data?: Array<{ state?: string; imageUrl?: string }>;
      }>,
      fetchJson(
        `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${encodeURIComponent(universeId)}&countPerUniverse=6&defaults=true&size=768x432&format=Png&isCircular=false`
      ) as Promise<{
        data?: Array<{
          thumbnails?: Array<{ state?: string; imageUrl?: string }>;
        }>;
      }>,
      fetchJson(
        `https://apis.roblox.com/virtual-events/v1/universes/${encodeURIComponent(universeId)}/virtual-events`
      ).catch(() => ({ data: [] })) as Promise<{
        data?: RawRobloxVirtualEvent[];
      }>,
    ]);

    const game = gamesRes?.data?.[0];
    if (!game) throw new Error('Roblox Games API returned empty dataset.');

    if (game.creator?.type === 'Group' && typeof game.creator.id === 'number') {
      robloxCreatorId = game.creator.id;
    }

    const nextUpdated = typeof game.updated === 'string' ? game.updated : null;
    if (
      nextUpdated &&
      previous?.roblox?.updatedAt &&
      Date.parse(nextUpdated) > Date.parse(previous.roblox.updatedAt)
    ) {
      robloxUpdatedChanged = true;
    }

    const iconUrl =
      iconsRes?.data?.[0]?.state === 'Completed'
        ? sanitizeSafeHttpsUrl(iconsRes.data[0].imageUrl)
        : robloxData.iconUrl;

    const artUrls =
      thumbsRes?.data?.[0]?.thumbnails
        ?.filter((t) => t.state === 'Completed')
        .map((t) => sanitizeSafeHttpsUrl(t.imageUrl))
        .filter((u): u is string => Boolean(u)) || robloxData.artUrls;

    robloxData = {
      universeId,
      rootPlaceId: game.rootPlaceId ? String(game.rootPlaceId) : null,
      name: game.name || 'Steal An Egg',
      description: game.description || null,
      creatorName: game.creator?.name || null,
      playing: typeof game.playing === 'number' ? game.playing : null,
      visits: typeof game.visits === 'number' ? game.visits : null,
      favoritedCount:
        typeof game.favoritedCount === 'number' ? game.favoritedCount : null,
      maxPlayers: typeof game.maxPlayers === 'number' ? game.maxPlayers : null,
      updatedAt: nextUpdated,
      iconUrl,
      artUrls,
    };

    virtualEvents = Array.isArray(virtualEventsRes?.data)
      ? virtualEventsRes.data
      : [];

    // Resolve Virtual Event banner thumbnails + optional Creator Group Shout in parallel
    const mediaIds = Array.from(
      new Set(
        virtualEvents
          .map((e) => e.thumbnails?.[0]?.mediaId)
          .filter((id): id is number => typeof id === 'number')
      )
    ).slice(0, 20);

    const [eventThumbsRes, groupRes] = await Promise.all([
      mediaIds.length > 0
        ? (fetchJson(
            `https://thumbnails.roblox.com/v1/assets?assetIds=${mediaIds.join(',')}&size=768x432&format=Png&isCircular=false`
          ).catch(() => null) as Promise<{
            data?: Array<{ targetId?: number; state?: string; imageUrl?: string }>;
          } | null>)
        : Promise.resolve(null),
      robloxCreatorId
        ? (fetchJson(
            `https://groups.roblox.com/v1/groups/${robloxCreatorId}`
          ).catch(() => null) as Promise<{
            shout?: { body?: string; updated?: string } | null;
          } | null>)
        : Promise.resolve(null),
    ]);

    for (const t of eventThumbsRes?.data || []) {
      if (typeof t.targetId === 'number' && t.state === 'Completed') {
        const safe = sanitizeSafeHttpsUrl(t.imageUrl);
        if (safe) virtualEventThumbMap.set(t.targetId, safe);
      }
    }

    if (groupRes?.shout?.body) {
      robloxGroupShoutText = groupRes.shout.body;
      robloxGroupShoutDate = groupRes.shout.updated || nowIso;
    }
  } catch (err) {
    robloxStatus = 'error';
    errors.push(err instanceof Error ? err.message : 'Roblox API fetch failed');
  }

  // 2. Fetch Pets, Eggs, Drop Rates, Biomes, Mutations, Events, Admin Abuse, Codes from Fandom Wiki (CC-BY-SA)
  let petsAndEggs: PetEggItem[] = previous?.petsAndEggs || [];
  let biomes: BiomeItem[] = previous?.biomes || [];
  let mutations: MutationItem[] = previous?.mutations || [];
  let events: EventItem[] = previous?.events || [];
  let updateNotes: UpdateNoteItem[] = previous?.updateNotes || [];
  let wikiCodes: CodeEntry[] = [];
  let adminAbusePetsFromWiki: PetEggItem[] = [];
  let adminAbuseWikiNotes: string[] = [];
  let wikiStatus: 'ok' | 'error' = 'ok';

  try {
    const [coreModulesRes, listsRes] = await Promise.all([
      fetchJson(
        `${WIKI_API}?action=query&titles=${encodeURIComponent(
          'Module:Pets/Data|Module:IncomeCalculator/Data|Biomes|Mutations|Drop Rates|User:Codes|Enchanted Forest|Tundra'
        )}&prop=revisions&rvprop=content|timestamp&rvslots=main&format=json`
      ) as Promise<{
        query?: {
          pages?: Record<
            string,
            {
              title?: string;
              revisions?: Array<{
                timestamp?: string;
                slots?: { main?: { '*'?: string } };
              }>;
            }
          >;
        };
      }>,
      fetchJson(
        `${WIKI_API}?action=query&list=categorymembers|recentchanges|search&cmtitle=Category:Events&cmlimit=25&rcnamespace=0|828&rclimit=12&rcprop=title|timestamp|comment&srsearch=${encodeURIComponent(
          '"admin abuse"'
        )}&srlimit=12&format=json`
      ) as Promise<{
        query?: {
          categorymembers?: Array<{ title?: string }>;
          recentchanges?: Array<{
            title?: string;
            timestamp?: string;
            comment?: string;
          }>;
          search?: Array<{ title?: string }>;
        };
      }>,
    ]);

    const pagesByTitle = new Map<string, { content: string; timestamp: string }>();
    for (const p of Object.values(coreModulesRes.query?.pages || {})) {
      const rev = p.revisions?.[0];
      const content = rev?.slots?.main?.['*'] || '';
      const timestamp = rev?.timestamp || nowIso;
      if (p.title) pagesByTitle.set(p.title, { content, timestamp });
    }

    const petsLua = pagesByTitle.get('Module:Pets/Data')?.content || '';
    const calcLua = pagesByTitle.get('Module:IncomeCalculator/Data')?.content || '';
    const biomesWiki = pagesByTitle.get('Biomes')?.content || '';
    const mutationsWiki = pagesByTitle.get('Mutations')?.content || '';
    const dropRatesWiki = pagesByTitle.get('Drop Rates')?.content || '';
    const userCodesEntry = pagesByTitle.get('User:Codes');

    const petRecords = parseLuaPetModule(petsLua);
    const calcRecords = parseLuaPetModule(calcLua);
    const weightByPetKey = new Map<string, number>();
    for (const c of calcRecords) {
      if (c.weight !== null && Number.isFinite(c.weight)) {
        weightByPetKey.set(`${c.rarity}::${c.name}`.toLowerCase(), c.weight);
      }
    }

    const dropRateMap = parseDropRatesWikitext(dropRatesWiki);
    const parsedBiomes = parseBiomesWikitext(biomesWiki);
    const parsedMutations = parseMutationsWikitext(mutationsWiki);

    // Fetch Events pages + Admin Abuse wiki search result pages in one batched query
    const eventTitles = (listsRes.query?.categorymembers || [])
      .map((m) => m.title)
      .filter((t): t is string => Boolean(t));
    const adminSearchTitles = (listsRes.query?.search || [])
      .map((s) => s.title)
      .filter((t): t is string => Boolean(t) && t !== 'Eggs' && t !== 'Mutations');

    const combinedDetailTitles = Array.from(
      new Set([...eventTitles.slice(0, 15), ...adminSearchTitles.slice(0, 8)])
    ).slice(0, 23);

    const parsedEvents: EventItem[] = [];
    const adminPetTitlesFound = new Set<string>();

    if (combinedDetailTitles.length > 0) {
      const detailRes = (await fetchJson(
        `${WIKI_API}?action=query&titles=${encodeURIComponent(
          combinedDetailTitles.join('|')
        )}&prop=revisions|pageimages&piprop=thumbnail&pithumbsize=640&rvprop=content|timestamp&rvslots=main&format=json`
      )) as {
        query?: {
          pages?: Record<
            string,
            {
              title?: string;
              thumbnail?: { source?: string };
              revisions?: Array<{
                timestamp?: string;
                slots?: { main?: { '*'?: string } };
              }>;
            }
          >;
        };
      };

      const eventTitleSet = new Set(eventTitles);
      for (const ep of Object.values(detailRes.query?.pages || {})) {
        if (!ep.title) continue;
        const rawText = ep.revisions?.[0]?.slots?.main?.['*'] || '';
        const cleanSummary = stripWikiMarkup(rawText).slice(0, 340) || null;

        if (eventTitleSet.has(ep.title)) {
          parsedEvents.push({
            id: `evt-${slugify(ep.title)}`,
            title: ep.title,
            summary: cleanSummary,
            imageUrl: sanitizeSafeHttpsUrl(ep.thumbnail?.source),
            wikiUrl: toWikiUrl(ep.title),
          });
        }

        if (/admin abuse/i.test(rawText)) {
          if (rawText.includes('{{Detail')) {
            adminPetTitlesFound.add(ep.title.toLowerCase());
            const descMatch = rawText.match(/description\s*=\s*([^\n|}]+)/i);
            if (descMatch) {
              adminAbuseWikiNotes.push(
                `${ep.title}: ${stripWikiMarkup(descMatch[1])}`
              );
            }
          }
        }
      }
    }

    // Fetch complete index of uploaded wiki images (.png, .webp, .jpg) in ~2 batched API calls
    const imageCatalog = await fetchAllWikiImages();

    if (petRecords.length > 0) {
      petsAndEggs = petRecords.map((p) => {
        const weight =
          p.weight ??
          weightByPetKey.get(`${p.rarity}::${p.name}`.toLowerCase()) ??
          null;
        const hatchChance = dropRateMap.get(p.name.toLowerCase()) || null;
        return {
          id: `${slugify(p.rarity)}-${slugify(p.name)}`,
          name: p.name,
          eggName: `${p.name} Egg`,
          rarity: p.rarity,
          biome: p.biome || 'Unknown',
          incomeText: p.incomeText,
          incomePerSec: parseIncomeToNumber(p.incomeText),
          baseWeight: weight,
          hatchChance,
          petImageUrl: resolvePetImageUrl(imageCatalog, p.name, p.imageFile),
          eggImageUrl: resolveEggImageUrl(
            imageCatalog,
            p.name,
            p.rarity,
            p.biome || 'Unknown'
          ),
          wikiUrl: toWikiUrl(p.name),
        };
      });

      adminAbusePetsFromWiki = petsAndEggs.filter((p) =>
        adminPetTitlesFound.has(p.name.toLowerCase())
      );
    }

    if (parsedBiomes.length > 0) {
      biomes = parsedBiomes.map((b) => ({
        id: `biome-${slugify(b.name)}`,
        name: b.name,
        speedRequirement: b.speedRequirement,
        guardian: b.guardian,
        description: b.description,
        limitedTime: b.limitedTime,
        imageUrl:
          lookupCatalogImage(imageCatalog, b.imageFile) ||
          lookupCatalogImage(imageCatalog, b.name),
        wikiUrl: toWikiUrl(b.name),
      }));
    }

    if (parsedMutations.length > 0) {
      mutations = parsedMutations.map((m) => ({
        id: `mut-${slugify(m.name)}`,
        name: m.name,
        multiplierText: m.multiplierText,
        multiplier: m.multiplier,
        description: m.description,
        imageUrl:
          lookupCatalogImage(imageCatalog, m.imageFile) ||
          lookupCatalogImage(imageCatalog, m.name),
        wikiUrl: toWikiUrl('Mutations'),
      }));
    }

    if (parsedEvents.length > 0) {
      events = parsedEvents;
    }

    // Parse community Wiki User:Codes strictly as Unconfirmed
    if (userCodesEntry?.content) {
      const codeMatch = userCodesEntry.content.match(
        /Code\s*\d*\)\s*([^\n]+)/i
      );
      if (codeMatch) {
        const rawCode = stripWikiMarkup(codeMatch[1]).slice(0, 60);
        if (rawCode) {
          wikiCodes.push({
            id: `wiki-user-code-${slugify(rawCode)}`,
            code: rawCode,
            reward: 'Listed on community wiki User:Codes page (not developer-verified)',
            status: 'Unconfirmed',
            sourceName: 'Steal An Egg Fandom Wiki (User:Codes)',
            sourceUrl: toWikiUrl('User:Codes'),
            date: userCodesEntry.timestamp,
            lastCheckedAt: nowIso,
          });
        }
      }
    }

    // Build Update Notes from Roblox timestamp + Wiki recent changes
    const nextNotes: UpdateNoteItem[] = [];
    if (robloxData.updatedAt) {
      nextNotes.push({
        id: `roblox-upd-${robloxData.updatedAt}`,
        title: `${robloxData.name} — Latest Roblox Game Update`,
        timestamp: robloxData.updatedAt,
        source: 'roblox',
        summary: robloxUpdatedChanged
          ? 'Roblox reported a newer game update timestamp during the automatic sync.'
          : 'Latest published update timestamp reported by Roblox Games API.',
        url: robloxData.rootPlaceId
          ? `https://www.roblox.com/games/${robloxData.rootPlaceId}`
          : null,
      });
    }

    const seenWikiTitles = new Set<string>();
    for (const rc of listsRes.query?.recentchanges || []) {
      if (!rc.title || !rc.timestamp || seenWikiTitles.has(rc.title)) continue;
      seenWikiTitles.add(rc.title);
      nextNotes.push({
        id: `wiki-rc-${slugify(rc.title)}-${rc.timestamp}`,
        title: rc.title,
        timestamp: rc.timestamp,
        source: 'wiki',
        summary: rc.comment
          ? rc.comment.slice(0, 180)
          : `Community wiki entry updated on ${rc.title}.`,
        url: toWikiUrl(rc.title),
      });
    }

    if (nextNotes.length > 0) {
      updateNotes = nextNotes.slice(0, 15);
    }
  } catch (err) {
    wikiStatus = 'error';
    errors.push(err instanceof Error ? err.message : 'Fandom Wiki API fetch failed');
  }

  // 3. YouTube Data API v3 (Secret YOUTUBE_API_KEY, throttled to every 30 minutes to stay within 10,000 free units/day)
  let youtubeSection: YouTubeFeedSection = previous?.youtube || {
    status: env.YOUTUBE_API_KEY?.trim() ? 'live' : 'unconfigured',
    videos: [],
    lastCheckedAt: null,
    nextCheckAfterAt: null,
    checkIntervalMinutes: YOUTUBE_CHECK_INTERVAL_MINUTES,
    errorMessage: env.YOUTUBE_API_KEY?.trim()
      ? null
      : 'YOUTUBE_API_KEY Cloudflare Secret is not configured yet.',
    sourceName: 'YouTube Data API v3',
  };

  const ytKey = env.YOUTUBE_API_KEY?.trim() || '';
  if (!ytKey) {
    youtubeSection = {
      status: 'unconfigured',
      videos: previous?.youtube?.videos || [],
      lastCheckedAt: previous?.youtube?.lastCheckedAt || null,
      nextCheckAfterAt: null,
      checkIntervalMinutes: YOUTUBE_CHECK_INTERVAL_MINUTES,
      errorMessage:
        'YOUTUBE_API_KEY secret is not configured yet. Add it in Cloudflare Workers Secrets to enable 30-minute video checks.',
      sourceName: 'YouTube Data API v3',
    };
  } else {
    const prevYtMs = previous?.youtube?.lastCheckedAt
      ? Date.parse(previous.youtube.lastCheckedAt)
      : 0;
    const dueForYouTubeCheck =
      !prevYtMs ||
      Number.isNaN(prevYtMs) ||
      nowMs - prevYtMs >= YOUTUBE_MIN_INTERVAL_MS ||
      (previous?.youtube?.videos?.length ?? 0) === 0;

    if (dueForYouTubeCheck) {
      try {
        const ytUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(
          '"Steal an Egg" Roblox'
        )}&type=video&order=date&maxResults=12&key=${encodeURIComponent(ytUrlSafeKey(ytKey))}`;

        const ytRes = (await fetchJson(ytUrl)) as {
          items?: Array<{
            id?: { videoId?: string };
            snippet?: {
              title?: string;
              channelTitle?: string;
              publishedAt?: string;
              description?: string;
              thumbnails?: {
                high?: { url?: string };
                medium?: { url?: string };
                default?: { url?: string };
              };
            };
          }>;
        };

        const videos: YouTubeVideoEntry[] = [];
        for (const item of ytRes.items || []) {
          const vid = item.id?.videoId;
          const sn = item.snippet;
          if (!vid || !sn?.title) continue;
          videos.push({
            id: vid,
            title: decodeHtmlEntities(sn.title),
            thumbnailUrl:
              sanitizeSafeHttpsUrl(sn.thumbnails?.high?.url) ||
              sanitizeSafeHttpsUrl(sn.thumbnails?.medium?.url) ||
              sanitizeSafeHttpsUrl(sn.thumbnails?.default?.url),
            channelTitle: decodeHtmlEntities(sn.channelTitle || 'Unknown Channel'),
            publishedAt: sn.publishedAt || nowIso,
            videoUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(vid)}`,
            descriptionSnippet: decodeHtmlEntities(sn.description || ''),
          });
        }

        youtubeSection = {
          status: 'live',
          videos,
          lastCheckedAt: nowIso,
          nextCheckAfterAt: new Date(
            nowMs + YOUTUBE_CHECK_INTERVAL_MINUTES * 60 * 1000
          ).toISOString(),
          checkIntervalMinutes: YOUTUBE_CHECK_INTERVAL_MINUTES,
          errorMessage: null,
          sourceName: 'YouTube Data API v3',
        };
      } catch (err) {
        // Never leak YOUTUBE_API_KEY in error string; preserve previous videos
        const safeErr =
          err instanceof Error
            ? err.message.replace(/key=[^&\s]+/gi, 'key=***')
            : 'YouTube API request failed';
        youtubeSection = {
          status: 'error',
          videos: previous?.youtube?.videos || [],
          lastCheckedAt: previous?.youtube?.lastCheckedAt || null,
          nextCheckAfterAt: new Date(
            nowMs + YOUTUBE_CHECK_INTERVAL_MINUTES * 60 * 1000
          ).toISOString(),
          checkIntervalMinutes: YOUTUBE_CHECK_INTERVAL_MINUTES,
          errorMessage: `${safeErr} — showing last good saved videos.`,
          sourceName: 'YouTube Data API v3',
        };
      }
    }
  }

  // 4. Assemble Live Events (Enchanted Night, Tundra nights, Rift, Admin Abuse, + any new Roblox/Wiki event)
  const liveEvents = buildLiveEvents(
    petsAndEggs,
    biomes,
    mutations,
    events,
    virtualEvents,
    virtualEventThumbMap,
    adminAbusePetsFromWiki,
    robloxData.rootPlaceId,
    nowIso
  );

  // 5. Assemble Admin Abuse Log from real Roblox Virtual Events + Wiki Admin Abuse records
  const adminAbuseLog = buildAdminAbuseLog(
    virtualEvents,
    virtualEventThumbMap,
    petsAndEggs,
    mutations,
    adminAbusePetsFromWiki,
    adminAbuseWikiNotes,
    robloxData.rootPlaceId
  );

  // 6. Assemble Codes (Official Roblox = Confirmed, Wiki/YouTube = Unconfirmed)
  const codes = buildCodesList(
    robloxData,
    robloxGroupShoutText,
    robloxGroupShoutDate,
    wikiCodes,
    youtubeSection.videos,
    nowIso
  );

  // 7. Spawn Log (Honest disclosure: no public real-time Roblox server spawn feed exists)
  const spawnLog = {
    reports: [],
    automaticAvailable: false,
    statusNote:
      'No public Roblox API or reusable wiki feed provides live in-server egg spawn reports. EggPulse does not invent spawns or scrape sites that prohibit it.',
    lastCheckedAt: nowIso,
    sourceName: 'Roblox Public APIs & Steal An Egg Fandom Wiki',
  };

  const anySuccess = robloxStatus === 'ok' || wikiStatus === 'ok';
  const bothOk = robloxStatus === 'ok' && wikiStatus === 'ok';

  return {
    roblox: robloxData,
    petsAndEggs,
    biomes,
    mutations,
    events,
    liveEvents,
    adminAbuseLog,
    spawnLog,
    codes,
    youtube: youtubeSection,
    updateNotes,
    sync: {
      status: bothOk ? 'live' : anySuccess ? 'partial' : 'fallback',
      lastSuccessfulSyncAt: anySuccess
        ? nowIso
        : previous?.sync?.lastSuccessfulSyncAt || null,
      lastAttemptedAt: nowIso,
      robloxUpdatedChanged,
      robloxStatus,
      wikiStatus,
      errorMessage: errors.length > 0 ? errors.join(' | ') : null,
      sources: [
        {
          name: 'Roblox Games, Thumbnails & Virtual Events APIs',
          url: 'https://games.roblox.com',
          license: 'Public Roblox Telemetry, Event Schedule & Asset APIs',
          notes: `Universe ID ${universeId} — live players, visits, scheduled events, and official thumbnails.`,
        },
        {
          name: 'Steal An Egg Fandom Wiki (MediaWiki API)',
          url: 'https://stealanegg.fandom.com',
          license: 'CC-BY-SA (Attribution-ShareAlike)',
          notes:
            'Automatic JSON API reader for Module:Pets/Data, Drop Rates, Biomes, Mutations, Events, and imageinfo URLs.',
        },
        {
          name: 'YouTube Data API v3',
          url: 'https://developers.google.com/youtube/v3',
          license: 'Official Google YouTube Data API (30-min Cron Throttle)',
          notes:
            'Fetches newest Steal an Egg videos every 30 minutes (max 4,800/10,000 daily free units) using Cloudflare Secret YOUTUBE_API_KEY.',
        },
      ],
    },
  };
}

function ytUrlSafeKey(key: string): string {
  return key.replace(/\s+/g, '');
}

function buildLiveEvents(
  pets: PetEggItem[],
  biomes: BiomeItem[],
  mutations: MutationItem[],
  wikiEvents: EventItem[],
  robloxEvents: RawRobloxVirtualEvent[],
  thumbMap: Map<number, string>,
  adminAbusePets: PetEggItem[],
  rootPlaceId: string | null,
  nowIso: string
): LiveEventEntry[] {
  const results: LiveEventEntry[] = [];
  const usedIds = new Set<string>();
  const robloxGameUrl = rootPlaceId
    ? `https://www.roblox.com/games/${rootPlaceId}`
    : 'https://www.roblox.com';

  // Sort Roblox virtual events newest startUtc first
  const sortedRoblox = [...robloxEvents].sort((a, b) => {
    const tA = Date.parse(a.eventTime?.startUtc || '') || 0;
    const tB = Date.parse(b.eventTime?.startUtc || '') || 0;
    return tB - tA;
  });

  // Helper to find matching biome/pets
  const petsByBiome = (needle: string) =>
    pets.filter((p) => p.biome.toLowerCase().includes(needle.toLowerCase()));

  // A. Core Requested Event 1: Enchanted Night / Enchanted Forest
  const enchantedBiome = biomes.find((b) =>
    b.name.toLowerCase().includes('enchanted')
  );
  const enchantedMut = mutations.find((m) =>
    m.name.toLowerCase().includes('enchanted')
  );
  const enchantedRoblox = sortedRoblox.find((e) =>
    `${e.displayTitle || ''} ${e.displayDescription || ''}`
      .toLowerCase()
      .includes('enchanted')
  );
  const enchantedPets = petsByBiome('enchanted');
  const activeEnchantedWindow =
    enchantedRoblox?.eventTime?.startUtc &&
    enchantedRoblox?.eventTime?.endUtc &&
    Date.parse(enchantedRoblox.eventTime.endUtc) > Date.now();

  results.push({
    id: 'core-enchanted-night',
    name: 'Enchanted Night / Enchanted Forest',
    category: 'core',
    whatHappens: [
      enchantedBiome?.description ||
        'Deep forest zone beyond Forest featuring Enchanted Forest eggs.',
      enchantedMut?.description
        ? `Enchanted Mutation (${enchantedMut.multiplierText || 'x2.75'}): ${enchantedMut.description}`
        : null,
    ]
      .filter(Boolean)
      .join(' '),
    eggs: toEggRefs(enchantedPets, 12),
    schedule: activeEnchantedWindow
      ? {
          kind: 'window',
          startUtc: enchantedRoblox!.eventTime!.startUtc!,
          endUtc: enchantedRoblox!.eventTime!.endUtc!,
        }
      : {
          kind: 'unscheduled',
          reason:
            'No fixed clock countdown is published on Roblox Events or the wiki for Enchanted Night cycles.',
        },
    imageUrl:
      enchantedBiome?.imageUrl ||
      (enchantedRoblox?.thumbnails?.[0]?.mediaId
        ? thumbMap.get(enchantedRoblox.thumbnails[0].mediaId) || null
        : null),
    sourceName: 'Steal An Egg Fandom Wiki (Enchanted Forest & Mutations)',
    sourceUrl: toWikiUrl('Enchanted Forest'),
    lastUpdatedAt: nowIso,
  });
  usedIds.add('core-enchanted-night');

  // B. Core Requested Event 2: Tundra nights / Tundra & Dragon World
  const tundraBiome = biomes.find((b) =>
    b.name.toLowerCase().includes('tundra')
  );
  const tundraRoblox = sortedRoblox.find((e) =>
    `${e.displayTitle || ''} ${e.displayDescription || ''}`
      .toLowerCase()
      .match(/tundra|frozen awakening|snowstorm/)
  );
  const tundraPets = petsByBiome('tundra');
  const activeTundraWindow =
    tundraRoblox?.eventTime?.startUtc &&
    tundraRoblox?.eventTime?.endUtc &&
    Date.parse(tundraRoblox.eventTime.endUtc) > Date.now();

  results.push({
    id: 'core-tundra-nights',
    name: 'Tundra Nights / Tundra',
    category: 'core',
    whatHappens: [
      tundraBiome?.description ||
        'Frozen tundra zone (300B speed requirement) linked to Frozen Awakening and Dragon Forge mutations (Aurora x3.2, Frostbite x3, Arctic x2.8).',
      tundraRoblox?.displayDescription
        ? `Roblox event note: ${tundraRoblox.displayDescription.replace(/\n+/g, ' ').slice(0, 220)}`
        : null,
    ]
      .filter(Boolean)
      .join(' '),
    eggs: toEggRefs(tundraPets, 12),
    schedule: activeTundraWindow
      ? {
          kind: 'window',
          startUtc: tundraRoblox!.eventTime!.startUtc!,
          endUtc: tundraRoblox!.eventTime!.endUtc!,
        }
      : {
          kind: 'unscheduled',
          reason:
            'No fixed clock countdown is published on Roblox Events or the wiki for Tundra nights.',
        },
    imageUrl:
      tundraBiome?.imageUrl ||
      (tundraRoblox?.thumbnails?.[0]?.mediaId
        ? thumbMap.get(tundraRoblox.thumbnails[0].mediaId) || null
        : null),
    sourceName: 'Steal An Egg Fandom Wiki (Tundra) & Roblox Virtual Events',
    sourceUrl: toWikiUrl('Tundra'),
    lastUpdatedAt: nowIso,
  });
  usedIds.add('core-tundra-nights');

  // C. Core Requested Event 3: Rift Event
  const riftWiki = wikiEvents.find((e) => e.title.toLowerCase().includes('rift'));
  const riftPets = petsByBiome('rift');
  results.push({
    id: 'core-rift-event',
    name: 'Rift Event',
    category: 'core',
    whatHappens:
      riftWiki?.summary ||
      'A Rift opens across the map every 30 minutes. Enter and defeat the Overlord to earn Boss Tokens and Boss Mastery Points for Rift Egg rewards and the Fractured mutation.',
    eggs: toEggRefs(riftPets, 18),
    schedule: {
      kind: 'recurring',
      intervalMinutes: 30,
      offsetMinutes: 0,
      scheduleText:
        'Rift Boss opens every 30 minutes (:00 and :30) · Permanent Rift banner cycles every ~3 hours',
    },
    imageUrl: riftWiki?.imageUrl || null,
    sourceName: 'Steal An Egg Fandom Wiki (Rift Event)',
    sourceUrl: toWikiUrl('Rift Event'),
    lastUpdatedAt: nowIso,
  });
  usedIds.add('core-rift-event');

  // D. Core Requested Event 4: Admin Abuse
  const adminRoblox = sortedRoblox.find((e) =>
    `${e.displayTitle || ''} ${e.displayDescription || ''}`
      .toLowerCase()
      .includes('admin abuse')
  );
  const activeAdminWindow =
    adminRoblox?.eventTime?.startUtc &&
    adminRoblox?.eventTime?.endUtc &&
    Date.parse(adminRoblox.eventTime.endUtc) > Date.now();

  results.push({
    id: 'core-admin-abuse',
    name: 'Admin Abuse',
    category: 'core',
    whatHappens:
      'Live developer-triggered chaos session where admins spawn exclusive Admin Abuse eggs/pets (such as Acornelius, Executive Raccoon, Frostheart Colossus, Midnight Mimic, and Sproutling) and random mutations (including Spirit Bloom and Bloom).',
    eggs: toEggRefs(adminAbusePets, 12),
    schedule: activeAdminWindow
      ? {
          kind: 'window',
          startUtc: adminRoblox!.eventTime!.startUtc!,
          endUtc: adminRoblox!.eventTime!.endUtc!,
        }
      : {
          kind: 'unscheduled',
          reason:
            'No upcoming Admin Abuse timestamp is currently scheduled on Roblox Virtual Events (developers trigger live sessions dynamically).',
        },
    imageUrl:
      adminRoblox?.thumbnails?.[0]?.mediaId
        ? thumbMap.get(adminRoblox.thumbnails[0].mediaId) || null
        : adminAbusePets[0]?.petImageUrl || null,
    sourceName: 'Roblox Virtual Events API & Fandom Wiki',
    sourceUrl: robloxGameUrl,
    lastUpdatedAt: nowIso,
  });
  usedIds.add('core-admin-abuse');

  // E. Any upcoming, active, or recent Roblox Virtual Events (automatic discovery of any new event!)
  for (const rv of sortedRoblox) {
    const title = (rv.displayTitle || rv.title || '').trim();
    if (!title || !rv.eventTime?.startUtc || !rv.eventTime?.endUtc) continue;
    const id = `roblox-evt-${rv.id || slugify(title)}`;
    if (usedIds.has(id)) continue;

    // Match eggs mentioned in biome or Christmas/Halloween/Alien keywords
    const lower = `${title} ${rv.displayDescription || ''}`.toLowerCase();
    let matchedPets: PetEggItem[] = [];
    if (lower.includes('christmas') || lower.includes('krampus') || lower.includes('trading')) {
      matchedPets = pets.filter((p) =>
        ['christmas', 'krampus', 'candycane', 'nutcracker', 'snow'].some((k) =>
          p.biome.toLowerCase().includes(k)
        )
      );
    } else if (lower.includes('alien')) {
      matchedPets = petsByBiome('alien');
    } else if (lower.includes('halloween')) {
      matchedPets = petsByBiome('halloween');
    } else if (lower.includes('angel') || lower.includes('demon')) {
      matchedPets = petsByBiome('angels');
    }

    results.push({
      id,
      name: title,
      category: 'roblox',
      whatHappens:
        (rv.displayDescription || rv.description || rv.displaySubtitle || '')
          .replace(/\n+/g, ' ')
          .trim() || 'Official scheduled Roblox event.',
      eggs: toEggRefs(matchedPets, 12),
      schedule: {
        kind: 'window',
        startUtc: rv.eventTime.startUtc,
        endUtc: rv.eventTime.endUtc,
      },
      imageUrl: rv.thumbnails?.[0]?.mediaId
        ? thumbMap.get(rv.thumbnails[0].mediaId) || null
        : null,
      sourceName: 'Roblox Virtual Events API',
      sourceUrl: rv.id
        ? `https://www.roblox.com/events/${rv.id}`
        : robloxGameUrl,
      lastUpdatedAt: nowIso,
    });
    usedIds.add(id);
  }

  // F. Additional Wiki Events (Dr. Scramble, Racing, Thanksgiving, Halloween, plus any new Category:Events entry)
  for (const we of wikiEvents) {
    if (we.title.toLowerCase().includes('rift')) continue; // Already included in Core
    const id = `wiki-evt-${slugify(we.title)}`;
    if (usedIds.has(id)) continue;

    let matchedPets: PetEggItem[] = [];
    if (we.title.toLowerCase().includes('halloween')) {
      matchedPets = petsByBiome('halloween');
    } else if (we.title.toLowerCase().includes('scramble')) {
      matchedPets = pets.filter((p) => p.rarity === 'Monster');
    } else {
      matchedPets = pets.filter((p) => p.biome === 'Event');
    }

    const recurring = detectRecurringSchedule(we.title, we.summary || '');
    results.push({
      id,
      name: we.title,
      category: 'wiki',
      whatHappens: we.summary || 'Community wiki event page.',
      eggs: toEggRefs(matchedPets, 12),
      schedule: recurring || {
        kind: 'unscheduled',
        reason: 'No fixed recurring clock schedule listed on the wiki page.',
      },
      imageUrl: we.imageUrl,
      sourceName: 'Steal An Egg Fandom Wiki (Category:Events)',
      sourceUrl: we.wikiUrl,
      lastUpdatedAt: nowIso,
    });
    usedIds.add(id);
  }

  return results;
}

function buildAdminAbuseLog(
  robloxEvents: RawRobloxVirtualEvent[],
  thumbMap: Map<number, string>,
  pets: PetEggItem[],
  mutations: MutationItem[],
  adminAbusePets: PetEggItem[],
  adminAbuseWikiNotes: string[],
  rootPlaceId: string | null
): AdminAbuseLogEntry[] {
  const entries: AdminAbuseLogEntry[] = [];
  const robloxGameUrl = rootPlaceId
    ? `https://www.roblox.com/games/${rootPlaceId}`
    : 'https://www.roblox.com';

  // 1. Wiki Admin Abuse Verified Records
  const bloomMuts = mutations.filter((m) =>
    ['spirit bloom', 'bloom'].includes(m.name.toLowerCase())
  );
  if (adminAbusePets.length > 0 || adminAbuseWikiNotes.length > 0) {
    entries.push({
      id: 'wiki-admin-abuse-documented',
      title: 'Wiki-Documented Admin Abuse Drops & Mutations',
      date: 'Ongoing / Multi-Update',
      whatHappens:
        adminAbuseWikiNotes.join(' · ') ||
        'Exclusive Admin Abuse pets and random mutations documented on the Steal An Egg Fandom Wiki.',
      newZones: [
        'Thanksgiving Admin Abuse',
        'Black Market Admin Abuse',
        'Frozen Awakening Admin Abuse',
        'Pumpkin Boss Admin Abuse',
        'Alien Planet Admin Abuse',
      ],
      boosts: bloomMuts.map(
        (m) => `${m.name} (${m.multiplierText || 'Multiplier listed on wiki'})`
      ),
      spawnedEggs: toEggRefs(adminAbusePets, 12),
      imageUrl: adminAbusePets[0]?.petImageUrl || null,
      sourceName: 'Steal An Egg Fandom Wiki',
      sourceUrl: toWikiUrl('Mutations'),
    });
  }

  // 2. Official Roblox Virtual Events (Admin Abuse + Major Update / Zone Drops)
  const sorted = [...robloxEvents].sort((a, b) => {
    const tA = Date.parse(a.eventTime?.startUtc || '') || 0;
    const tB = Date.parse(b.eventTime?.startUtc || '') || 0;
    return tB - tA;
  });

  for (const rv of sorted) {
    const title = (rv.displayTitle || rv.title || '').trim();
    const desc = (rv.displayDescription || rv.description || '')
      .replace(/\n+/g, ' ')
      .trim();
    const lower = `${title} ${desc}`.toLowerCase();

    const newZones: string[] = [];
    if (lower.includes('christmas world') || lower.includes('krampus')) {
      newZones.push('Christmas World', 'Krampus Castle');
    }
    if (lower.includes('trading')) newZones.push('Trade Hub');
    if (lower.includes('frozen awakening')) newZones.push('Tundra');
    if (lower.includes('alien biome')) newZones.push('Alien Planet');
    if (lower.includes('halloween dimension')) {
      newZones.push('Halloween Dimension', 'Graveyard', 'Haunted Swamp', 'Abandoned Manor');
    }
    if (lower.includes('enchanted forest')) newZones.push('Enchanted Forest');
    if (lower.includes('angels vs demons')) newZones.push('Angels & Demons');
    if (lower.includes('rift')) newZones.push('Rift');
    if (lower.includes('new zone')) newZones.push('New Zone');

    const boosts: string[] = [];
    if (lower.includes('admin abuse')) boosts.push('Admin Abuse Event');
    if (lower.includes('black market')) boosts.push('Slick Rick Black Market');
    if (lower.includes('mounts')) boosts.push('Pet Mounts');

    let matchedPets: PetEggItem[] = [];
    if (lower.includes('admin abuse')) matchedPets = adminAbusePets;
    else if (lower.includes('frozen awakening')) {
      matchedPets = pets.filter((p) => p.biome.toLowerCase().includes('tundra'));
    } else if (lower.includes('alien')) {
      matchedPets = pets.filter((p) => p.biome.toLowerCase().includes('alien'));
    } else if (lower.includes('enchanted')) {
      matchedPets = pets.filter((p) => p.biome.toLowerCase().includes('enchanted'));
    } else if (lower.includes('halloween')) {
      matchedPets = pets.filter((p) => p.biome.toLowerCase().includes('halloween'));
    } else if (lower.includes('rift')) {
      matchedPets = pets.filter((p) => p.biome.toLowerCase() === 'rift');
    }

    entries.push({
      id: `roblox-log-${rv.id || slugify(title)}`,
      title,
      date: rv.eventTime?.startUtc || 'Unknown date',
      whatHappens: desc || rv.displaySubtitle || 'Official Roblox event.',
      newZones,
      boosts,
      spawnedEggs: toEggRefs(matchedPets, 8),
      imageUrl: rv.thumbnails?.[0]?.mediaId
        ? thumbMap.get(rv.thumbnails[0].mediaId) || null
        : null,
      sourceName: 'Roblox Virtual Events API',
      sourceUrl: rv.id
        ? `https://www.roblox.com/events/${rv.id}`
        : robloxGameUrl,
    });
  }

  return entries;
}

function buildCodesList(
  roblox: RobloxGameInfo,
  groupShout: string,
  groupShoutDate: string | null,
  wikiCodes: CodeEntry[],
  videos: YouTubeVideoEntry[],
  nowIso: string
): CodeEntry[] {
  const codes: CodeEntry[] = [];
  const gameUrl = roblox.rootPlaceId
    ? `https://www.roblox.com/games/${roblox.rootPlaceId}`
    : 'https://www.roblox.com';

  // Official Roblox Description -> Confirmed
  if (roblox.description) {
    codes.push(
      ...extractCandidateCodesFromText(
        roblox.description,
        'Roblox Game Description (Official)',
        gameUrl,
        'Confirmed',
        roblox.updatedAt || nowIso,
        nowIso
      )
    );
  }

  // Official Roblox Group Shout -> Confirmed
  if (groupShout) {
    codes.push(
      ...extractCandidateCodesFromText(
        groupShout,
        'Roblox Creator Group Shout (Official)',
        gameUrl,
        'Confirmed',
        groupShoutDate || nowIso,
        nowIso
      )
    );
  }

  // Community Wiki User:Codes -> strictly Unconfirmed
  codes.push(...wikiCodes);

  // YouTube titles & descriptions -> strictly Unconfirmed ("A YouTube title is not proof.")
  for (const v of videos) {
    const candidates = extractCandidateCodesFromText(
      `${v.title} ${v.descriptionSnippet}`,
      `YouTube: ${v.channelTitle} (Title/Description)`,
      v.videoUrl,
      'Unconfirmed',
      v.publishedAt,
      nowIso
    );
    for (const c of candidates) {
      if (!codes.some((existing) => existing.code.toLowerCase() === c.code.toLowerCase())) {
        codes.push(c);
      }
    }
  }

  return codes;
}
