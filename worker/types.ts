export interface RobloxGameInfo {
  universeId: string;
  rootPlaceId: string | null;
  name: string;
  description: string | null;
  creatorName: string | null;
  playing: number | null;
  visits: number | null;
  favoritedCount: number | null;
  maxPlayers: number | null;
  updatedAt: string | null;
  iconUrl: string | null;
  artUrls: string[];
}

export interface PetEggItem {
  id: string;
  name: string;
  eggName: string;
  rarity: string;
  biome: string;
  incomeText: string | null;
  incomePerSec: number | null;
  baseWeight: number | null;
  hatchChance: string | null;
  petImageUrl: string | null;
  eggImageUrl: string | null;
  wikiUrl: string;
}

export interface BiomeItem {
  id: string;
  name: string;
  speedRequirement: string | null;
  guardian: string | null;
  description: string | null;
  limitedTime: boolean;
  imageUrl: string | null;
  wikiUrl: string;
}

export interface MutationItem {
  id: string;
  name: string;
  multiplierText: string | null;
  multiplier: number | null;
  description: string | null;
  imageUrl: string | null;
  wikiUrl: string;
}

export interface EventItem {
  id: string;
  title: string;
  summary: string | null;
  imageUrl: string | null;
  wikiUrl: string;
}

export interface LiveEventEggRef {
  name: string;
  eggName: string;
  rarity: string;
  imageUrl: string | null;
  wikiUrl: string;
}

export type EventScheduleSpec =
  | {
      kind: 'window';
      startUtc: string;
      endUtc: string;
    }
  | {
      kind: 'recurring';
      intervalMinutes: number;
      offsetMinutes: number;
      scheduleText: string;
    }
  | {
      kind: 'unscheduled';
      reason: string;
    };

export interface LiveEventEntry {
  id: string;
  name: string;
  category: 'core' | 'roblox' | 'wiki';
  whatHappens: string;
  eggs: LiveEventEggRef[];
  schedule: EventScheduleSpec;
  imageUrl: string | null;
  sourceName: string;
  sourceUrl: string;
  lastUpdatedAt: string;
}

export interface AdminAbuseLogEntry {
  id: string;
  title: string;
  date: string;
  whatHappens: string;
  newZones: string[];
  boosts: string[];
  spawnedEggs: LiveEventEggRef[];
  imageUrl: string | null;
  sourceName: string;
  sourceUrl: string;
}

export interface SpawnReportEntry {
  id: string;
  eggName: string;
  imageUrl: string | null;
  reportedAt: string;
  sourceName: string;
  sourceUrl: string | null;
}

export interface SpawnLogSection {
  reports: SpawnReportEntry[];
  automaticAvailable: boolean;
  statusNote: string;
  lastCheckedAt: string;
  sourceName: string;
}

export interface CodeEntry {
  id: string;
  code: string;
  reward: string | null;
  status: 'Confirmed' | 'Unconfirmed';
  sourceName: string;
  sourceUrl: string | null;
  date: string;
  lastCheckedAt: string;
}

export interface YouTubeVideoEntry {
  id: string;
  title: string;
  thumbnailUrl: string | null;
  channelTitle: string;
  publishedAt: string;
  videoUrl: string;
  descriptionSnippet: string;
}

export interface YouTubeFeedSection {
  status: 'live' | 'unconfigured' | 'error';
  videos: YouTubeVideoEntry[];
  lastCheckedAt: string | null;
  nextCheckAfterAt: string | null;
  checkIntervalMinutes: number;
  errorMessage: string | null;
  sourceName: string;
}

export interface UpdateNoteItem {
  id: string;
  title: string;
  timestamp: string;
  source: 'roblox' | 'wiki';
  summary: string;
  url: string | null;
}

export interface SyncStatusInfo {
  status: 'live' | 'partial' | 'fallback';
  lastSuccessfulSyncAt: string | null;
  lastAttemptedAt: string;
  robloxUpdatedChanged: boolean;
  robloxStatus: 'ok' | 'error';
  wikiStatus: 'ok' | 'error';
  errorMessage: string | null;
  sources: Array<{
    name: string;
    url: string;
    license: string;
    notes: string;
  }>;
}

export interface SiteDataSnapshot {
  roblox: RobloxGameInfo;
  petsAndEggs: PetEggItem[];
  biomes: BiomeItem[];
  mutations: MutationItem[];
  events: EventItem[];
  liveEvents: LiveEventEntry[];
  adminAbuseLog: AdminAbuseLogEntry[];
  spawnLog: SpawnLogSection;
  codes: CodeEntry[];
  youtube: YouTubeFeedSection;
  updateNotes: UpdateNoteItem[];
  sync: SyncStatusInfo;
}

export function formatMoneyPerSec(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value < 0) return 'Unknown';
  if (value >= 1e12) return `$${(value / 1e12).toFixed(2).replace(/\.?0+$/, '')}T/s`;
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2).replace(/\.?0+$/, '')}B/s`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2).replace(/\.?0+$/, '')}M/s`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(2).replace(/\.?0+$/, '')}K/s`;
  return `$${Math.round(value).toLocaleString('en-US')}/s`;
}

export function formatCompactCount(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'Unknown';
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toLocaleString('en-US');
}
