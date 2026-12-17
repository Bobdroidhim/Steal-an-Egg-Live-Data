export const RARITIES = [
  'Common',
  'Uncommon',
  'Rare',
  'Epic',
  'Legendary',
  'Mythic',
  'Cosmic',
  'Secret',
  'Eternal',
  'Divine',
] as const;

export type Rarity = (typeof RARITIES)[number];

export type ThemeId =
  | 'christmas-world'
  | 'trading-update'
  | 'halloween-event'
  | 'classic-forest';

export type EggEra =
  | 'Update 17 Christmas'
  | 'Event / Limited'
  | 'Classic Biomes';

export type EggPattern =
  | 'spots'
  | 'stripes'
  | 'frost'
  | 'swirl'
  | 'cracks'
  | 'crown'
  | 'stars'
  | 'vines';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  updateLabel: string;
  headline: string;
  subheadline: string;
  countdownTitle: string;
  countdownTargetIso: string;
  particleMode: 'snow' | 'frost' | 'embers' | 'fireflies';
  featuredBiome: string;
  accentPrimary: string;
  accentSecondary: string;
  surfaceTint: string;
  backdropGradient: string;
}

export interface EggEntry {
  id: string;
  name: string;
  rarity: Rarity;
  incomePerSec: number;
  oddsPercent: number | null;
  oddsLabel?: string;
  biome: string;
  era: EggEra;
  sourceLabel?: string;
  isFeatured?: boolean;
  updateTag: string;
  accentHex?: string;
  pattern?: EggPattern;
  shellPrimary?: string;
  shellSecondary?: string;
  imageUrl?: string;
  assetId?: string;
  description?: string;
}

export interface SpawnEventEntry {
  id: string;
  eggId: string;
  eggName: string;
  rarity: Rarity;
  mutationName: string;
  multiplier: number;
  modifiedIncomePerSec: number;
  biome: string;
  spawnLocation: string;
  serverLabel: string;
  timestamp: string;
  source: 'live' | 'webhook' | 'radar';
}

export interface PatchNoteEntry {
  id: string;
  version: string;
  title: string;
  publishedAt: string;
  themeId: ThemeId;
  highlights: string[];
}

export interface RobloxMediaInfo {
  universeId: string | null;
  iconUrl: string | null;
  bannerUrls: string[];
  fetchedAt: string;
  source: 'roblox-live' | 'cached' | 'unavailable';
}

export interface GameConfigState {
  activeThemeId: ThemeId;
  updateVersion: string;
  updateTitle: string;
  countdownTitle: string;
  countdownTargetIso: string;
  robloxUniverseId: string;
  lastKnownRobloxUpdated: string | null;
  updateDetected: boolean;
  detectedRobloxUpdatedAt: string | null;
  featuredMilestoneGoal: number;
  featuredMilestoneEggId: string;
  lastSyncedAt: string;
  eggs: EggEntry[];
  patchNotes: PatchNoteEntry[];
}

export interface MutationOption {
  id: string;
  name: string;
  multiplier: number;
  category: 'Standard' | 'Event' | 'Cosmic';
  accentHex: string;
}

export interface SizeOption {
  id: string;
  name: string;
  multiplier: number;
  weightRange: string;
}

export interface TraitOption {
  id: string;
  name: string;
  multiplier: number;
}

export interface HatchLogEntry {
  id: string;
  eggId: string;
  eggName: string;
  rarity: Rarity;
  biome: string;
  actionType: 'Hatched' | 'Stolen';
  mutationName: string;
  incomePerSec: number;
  playerName: string;
  timestamp: string;
}

export const THEME_REGISTRY: Record<ThemeId, ThemeConfig> = {
  'christmas-world': {
    id: 'christmas-world',
    name: 'Christmas World',
    updateLabel: 'Update 17 — Christmas World',
    headline: 'Winter Realm, Cursed Bells & Krampus Vault',
    subheadline:
      'Track every Update 17 hatch rate, Christmas Mines elevator departure, live rare egg spawns, and your 500,000 Cursed Bells sprint to Frosted Sovereign.',
    countdownTitle: 'Trading Opens — Dec 19, 15:00 UTC',
    countdownTargetIso: '2026-12-19T15:00:00Z',
    particleMode: 'snow',
    featuredBiome: 'Christmas Village',
    accentPrimary: '#2DD4BF',
    accentSecondary: '#F43F5E',
    surfaceTint: '#070B1A',
    backdropGradient:
      'radial-gradient(circle at 80% 20%, rgba(45, 212, 191, 0.18), transparent 48%), radial-gradient(circle at 20% 80%, rgba(244, 63, 94, 0.14), transparent 52%)',
  },
  'trading-update': {
    id: 'trading-update',
    name: 'Trading Hub',
    updateLabel: 'Update 18 — Trading Hub & Castle Unlock',
    headline: 'Grand Frost Bazaar & Cross-Server Trading',
    subheadline:
      'Live trade valuations, mutation multipliers, and Krampus Castle boss drops calibrated for the global Trading Hub release.',
    countdownTitle: 'Season Finale Reset',
    countdownTargetIso: '2026-12-26T15:00:00Z',
    particleMode: 'frost',
    featuredBiome: 'Krampus Castle',
    accentPrimary: '#F59E0B',
    accentSecondary: '#38BDF8',
    surfaceTint: '#080F20',
    backdropGradient:
      'radial-gradient(circle at 82% 22%, rgba(245, 158, 11, 0.18), transparent 48%), radial-gradient(circle at 18% 78%, rgba(56, 189, 248, 0.14), transparent 52%)',
  },
  'halloween-event': {
    id: 'halloween-event',
    name: 'Harvest Event',
    updateLabel: 'Limited Event — Midnight Harvest',
    headline: 'Lantern Grove & Cursed Relic Drops',
    subheadline:
      'Track twilight spawn cycles, limited Harvest secrets, and spooky mutation multipliers across every server.',
    countdownTitle: 'Harvest Portal Closes',
    countdownTargetIso: '2026-12-21T20:00:00Z',
    particleMode: 'embers',
    featuredBiome: 'Halloween Grove',
    accentPrimary: '#FB923C',
    accentSecondary: '#A855F7',
    surfaceTint: '#0E0817',
    backdropGradient:
      'radial-gradient(circle at 80% 25%, rgba(251, 146, 60, 0.18), transparent 48%), radial-gradient(circle at 22% 78%, rgba(168, 85, 247, 0.16), transparent 52%)',
  },
  'classic-forest': {
    id: 'classic-forest',
    name: 'Classic Forest',
    updateLabel: 'Classic Era — Forest Sanctuary',
    headline: 'Foundational Biomes & Original Egg Index',
    subheadline:
      'Explore the classic progression from Forest Sprout Chicks through Abyss Ocean, Dino, and Astral Cosmic titans.',
    countdownTitle: 'Weekly Leaderboard Snapshot',
    countdownTargetIso: '2026-12-20T18:00:00Z',
    particleMode: 'fireflies',
    featuredBiome: 'Forest',
    accentPrimary: '#10B981',
    accentSecondary: '#EAB308',
    surfaceTint: '#06120D',
    backdropGradient:
      'radial-gradient(circle at 82% 24%, rgba(16, 185, 129, 0.18), transparent 48%), radial-gradient(circle at 20% 75%, rgba(234, 179, 8, 0.14), transparent 52%)',
  },
};

export const RARITY_STYLES: Record<
  Rarity,
  { color: string; bg: string; border: string; weight: number }
> = {
  Common: {
    color: '#CBD5E1',
    bg: 'rgba(148, 163, 184, 0.10)',
    border: 'rgba(148, 163, 184, 0.25)',
    weight: 1,
  },
  Uncommon: {
    color: '#4ADE80',
    bg: 'rgba(74, 222, 128, 0.10)',
    border: 'rgba(74, 222, 128, 0.28)',
    weight: 2.5,
  },
  Rare: {
    color: '#38BDF8',
    bg: 'rgba(56, 189, 248, 0.10)',
    border: 'rgba(56, 189, 248, 0.30)',
    weight: 6,
  },
  Epic: {
    color: '#C084FC',
    bg: 'rgba(192, 132, 252, 0.11)',
    border: 'rgba(192, 132, 252, 0.32)',
    weight: 15,
  },
  Legendary: {
    color: '#FBBF24',
    bg: 'rgba(251, 191, 36, 0.11)',
    border: 'rgba(251, 191, 36, 0.34)',
    weight: 45,
  },
  Mythic: {
    color: '#FB7185',
    bg: 'rgba(251, 113, 133, 0.12)',
    border: 'rgba(251, 113, 133, 0.36)',
    weight: 140,
  },
  Cosmic: {
    color: '#67E8F9',
    bg: 'rgba(103, 232, 249, 0.12)',
    border: 'rgba(103, 232, 249, 0.38)',
    weight: 480,
  },
  Secret: {
    color: '#F43F5E',
    bg: 'rgba(244, 63, 94, 0.14)',
    border: 'rgba(244, 63, 94, 0.42)',
    weight: 1800,
  },
  Eternal: {
    color: '#2DD4BF',
    bg: 'rgba(45, 212, 191, 0.14)',
    border: 'rgba(45, 212, 191, 0.45)',
    weight: 6500,
  },
  Divine: {
    color: '#FDE047',
    bg: 'rgba(253, 224, 71, 0.14)',
    border: 'rgba(253, 224, 71, 0.48)',
    weight: 22000,
  },
};

export const MUTATIONS: MutationOption[] = [
  { id: 'normal', name: 'Normal', multiplier: 1, category: 'Standard', accentHex: '#94A3B8' },
  { id: 'golden', name: 'Golden', multiplier: 1.5, category: 'Standard', accentHex: '#FBBF24' },
  { id: 'diamond', name: 'Diamond', multiplier: 2, category: 'Standard', accentHex: '#38BDF8' },
  { id: 'rainbow', name: 'Rainbow', multiplier: 2.5, category: 'Standard', accentHex: '#F472B6' },
  { id: 'candycane', name: 'Candycane', multiplier: 3, category: 'Event', accentHex: '#FB7185' },
  { id: 'vine', name: 'Vine', multiplier: 4, category: 'Event', accentHex: '#34D399' },
  { id: 'frosted-cursed', name: 'Frosted Cursed', multiplier: 5, category: 'Event', accentHex: '#7DD3FC' },
  { id: 'celestial-void', name: 'Celestial Void', multiplier: 6, category: 'Cosmic', accentHex: '#A78BFA' },
];

export const SIZE_TIERS: SizeOption[] = [
  { id: 'tiny', name: 'Tiny', multiplier: 0.85, weightRange: '0.4 – 0.8 kg' },
  { id: 'normal', name: 'Standard', multiplier: 1, weightRange: '1.0 – 2.5 kg' },
  { id: 'big', name: 'Big', multiplier: 1.35, weightRange: '3.0 – 6.0 kg' },
  { id: 'giant', name: 'Giant', multiplier: 1.85, weightRange: '7.5 – 14.0 kg' },
  { id: 'titan', name: 'Titan / Colossal', multiplier: 2.75, weightRange: '18.0+ kg' },
];

export const TRAIT_BONUSES: TraitOption[] = [
  { id: 'none', name: 'No Enchant', multiplier: 1 },
  { id: 'lucky', name: 'Winter Charm (+15%)', multiplier: 1.15 },
  { id: 'kings-aura', name: "King's Aura (+35%)", multiplier: 1.35 },
  { id: 'holiday-spirit', name: 'Holiday Spirit (+50%)', multiplier: 1.5 },
];

export const BIOME_ORDER = [
  'Christmas Crate Egg',
  'Christmas Village',
  'Candycane Forest',
  'Nutcracker Kingdom',
  'Krampus Castle',
  'Milestone Divine',
  'Halloween Grove',
  'Forest',
  'Lake',
  'Desert',
  'Jungle',
  'Snow',
  'Volcano',
  'Abyss Ocean',
  'Dino',
  'Cosmic',
] as const;

export const INITIAL_EGGS: EggEntry[] = [
  // Christmas Crate Egg (1,500 Cursed Bells)
  {
    id: 'xmas-crate-gingerman',
    name: 'Gingerman',
    rarity: 'Legendary',
    incomePerSec: 25_000,
    oddsPercent: 39,
    biome: 'Christmas Crate Egg',
    era: 'Update 17 Christmas',
    sourceLabel: '1,500 Cursed Bells',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'spots',
    shellPrimary: '#B45309',
    shellSecondary: '#FEF3C7',
    description: 'Spiced gingerbread shell baked inside the Christmas Crate.',
  },
  {
    id: 'xmas-crate-gift-trap',
    name: 'Gift Trap',
    rarity: 'Mythic',
    incomePerSec: 125_000,
    oddsPercent: 24,
    biome: 'Christmas Crate Egg',
    era: 'Update 17 Christmas',
    sourceLabel: '1,500 Cursed Bells',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'stripes',
    shellPrimary: '#DC2626',
    shellSecondary: '#FDE047',
    description: 'Ribbon-wrapped ambush egg coiled with gilded holiday bows.',
  },
  {
    id: 'xmas-crate-mr-snowball',
    name: 'Mr. Snowball',
    rarity: 'Cosmic',
    incomePerSec: 3_000_000,
    oddsPercent: 18,
    biome: 'Christmas Crate Egg',
    era: 'Update 17 Christmas',
    sourceLabel: '1,500 Cursed Bells',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'frost',
    shellPrimary: '#E0F2FE',
    shellSecondary: '#38BDF8',
    description: 'Dense glacial core radiating a crisp winter chill.',
  },
  {
    id: 'xmas-crate-dreadcracker',
    name: 'Dreadcracker',
    rarity: 'Cosmic',
    incomePerSec: 20_000_000,
    oddsPercent: 12,
    biome: 'Christmas Crate Egg',
    era: 'Update 17 Christmas',
    sourceLabel: '1,500 Cursed Bells',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'cracks',
    shellPrimary: '#7F1D1D',
    shellSecondary: '#FBBF24',
    description: 'Clockwork toy soldier egg armored in lacquered crimson.',
  },
  {
    id: 'xmas-crate-wicked-tinsel',
    name: 'Wicked Tinsel',
    rarity: 'Secret',
    incomePerSec: 550_000_000,
    oddsPercent: 6.5,
    biome: 'Christmas Crate Egg',
    era: 'Update 17 Christmas',
    sourceLabel: '1,500 Cursed Bells',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'swirl',
    shellPrimary: '#9F1239',
    shellSecondary: '#2DD4BF',
    description: 'Cursed iridescent garlands weave through its midnight shell.',
  },
  {
    id: 'xmas-crate-tree-spirit',
    name: 'Tree Spirit',
    rarity: 'Eternal',
    incomePerSec: 4_000_000_000,
    oddsPercent: 0.5,
    biome: 'Christmas Crate Egg',
    era: 'Update 17 Christmas',
    sourceLabel: '1,500 Cursed Bells',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'vines',
    shellPrimary: '#065F46',
    shellSecondary: '#FDE047',
    description: 'Ancient evergreen guardian crowned with starlight needles.',
  },

  // Christmas Village Biome
  {
    id: 'xmas-village-jinglebug',
    name: 'Jinglebug',
    rarity: 'Legendary',
    incomePerSec: 250_000,
    oddsPercent: 43.1,
    biome: 'Christmas Village',
    era: 'Update 17 Christmas',
    sourceLabel: 'Village Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'spots',
    shellPrimary: '#D97706',
    shellSecondary: '#34D399',
  },
  {
    id: 'xmas-village-bowbox',
    name: 'Bowbox',
    rarity: 'Mythic',
    incomePerSec: 1_400_000,
    oddsPercent: 37.51,
    biome: 'Christmas Village',
    era: 'Update 17 Christmas',
    sourceLabel: 'Village Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'stripes',
    shellPrimary: '#E11D48',
    shellSecondary: '#F8FAFC',
  },
  {
    id: 'xmas-village-chef-crumble',
    name: 'Chef Crumble',
    rarity: 'Cosmic',
    incomePerSec: 30_000_000,
    oddsPercent: 18.32,
    biome: 'Christmas Village',
    era: 'Update 17 Christmas',
    sourceLabel: 'Village Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'spots',
    shellPrimary: '#FDE68A',
    shellSecondary: '#92400E',
  },
  {
    id: 'xmas-village-borealis-jellyfish',
    name: 'Borealis Jellyfish',
    rarity: 'Secret',
    incomePerSec: 900_000_000,
    oddsPercent: 0.74,
    biome: 'Christmas Village',
    era: 'Update 17 Christmas',
    sourceLabel: 'Village Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'swirl',
    shellPrimary: '#0F766E',
    shellSecondary: '#A855F7',
    description: 'Bioluminescent aurora currents pulse beneath translucent ice.',
  },
  {
    id: 'xmas-village-pinecrest-turtle',
    name: 'Pinecrest Turtle',
    rarity: 'Eternal',
    incomePerSec: 4_000_000_000,
    oddsPercent: 0.31,
    biome: 'Christmas Village',
    era: 'Update 17 Christmas',
    sourceLabel: 'Village Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'frost',
    shellPrimary: '#047857',
    shellSecondary: '#7DD3FC',
    description: 'Snow-capped hexagonal plates forged in the Village tundra.',
  },
  {
    id: 'xmas-village-fractal-frost',
    name: 'Fractal Frost',
    rarity: 'Divine',
    incomePerSec: 16_000_000_000,
    oddsPercent: 0.056,
    biome: 'Christmas Village',
    era: 'Update 17 Christmas',
    sourceLabel: 'Village Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'crown',
    shellPrimary: '#1E3A8A',
    shellSecondary: '#67E8F9',
    description: 'Geometric ice prism with near-zero drop chance in Christmas Village.',
  },

  // Candycane Forest
  {
    id: 'candycane-peppermint-hopper',
    name: 'Peppermint Hopper',
    rarity: 'Rare',
    incomePerSec: 4_500,
    oddsPercent: 45,
    biome: 'Candycane Forest',
    era: 'Update 17 Christmas',
    sourceLabel: 'Candycane Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'stripes',
    shellPrimary: '#F8FAFC',
    shellSecondary: '#F43F5E',
  },
  {
    id: 'candycane-sugarplum-sprite',
    name: 'Sugarplum Sprite',
    rarity: 'Epic',
    incomePerSec: 18_000,
    oddsPercent: 32,
    biome: 'Candycane Forest',
    era: 'Update 17 Christmas',
    sourceLabel: 'Candycane Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'stars',
    shellPrimary: '#9333EA',
    shellSecondary: '#F9A8D4',
  },
  {
    id: 'candycane-ribbon-fox',
    name: 'Ribbon Fox',
    rarity: 'Legendary',
    incomePerSec: 420_000,
    oddsPercent: 16,
    biome: 'Candycane Forest',
    era: 'Update 17 Christmas',
    sourceLabel: 'Candycane Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'stripes',
    shellPrimary: '#EA580C',
    shellSecondary: '#FEF08A',
  },
  {
    id: 'candycane-frosted-lynx',
    name: 'Frosted Lynx',
    rarity: 'Mythic',
    incomePerSec: 2_800_000,
    oddsPercent: 5.8,
    biome: 'Candycane Forest',
    era: 'Update 17 Christmas',
    sourceLabel: 'Candycane Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'frost',
    shellPrimary: '#38BDF8',
    shellSecondary: '#F8FAFC',
  },
  {
    id: 'candycane-crimson-nutlet',
    name: 'Crimson Nutlet',
    rarity: 'Cosmic',
    incomePerSec: 45_000_000,
    oddsPercent: 1.05,
    biome: 'Candycane Forest',
    era: 'Update 17 Christmas',
    sourceLabel: 'Candycane Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'cracks',
    shellPrimary: '#BE123C',
    shellSecondary: '#FDE047',
  },
  {
    id: 'candycane-serpent',
    name: 'Candy Serpent',
    rarity: 'Secret',
    incomePerSec: 1_200_000_000,
    oddsPercent: 0.15,
    biome: 'Candycane Forest',
    era: 'Update 17 Christmas',
    sourceLabel: 'Candycane Spawn',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'stripes',
    shellPrimary: '#E11D48',
    shellSecondary: '#2DD4BF',
  },

  // Nutcracker Kingdom
  {
    id: 'nutcracker-toy-drummer',
    name: 'Toy Drummer',
    rarity: 'Epic',
    incomePerSec: 35_000,
    oddsPercent: 44,
    biome: 'Nutcracker Kingdom',
    era: 'Update 17 Christmas',
    sourceLabel: 'Kingdom Guard',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'stripes',
    shellPrimary: '#1D4ED8',
    shellSecondary: '#FACC15',
  },
  {
    id: 'nutcracker-tin-sentinel',
    name: 'Tin Sentinel',
    rarity: 'Legendary',
    incomePerSec: 650_000,
    oddsPercent: 31,
    biome: 'Nutcracker Kingdom',
    era: 'Update 17 Christmas',
    sourceLabel: 'Kingdom Guard',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'cracks',
    shellPrimary: '#475569',
    shellSecondary: '#E2E8F0',
  },
  {
    id: 'nutcracker-clockwork-stag',
    name: 'Clockwork Stag',
    rarity: 'Mythic',
    incomePerSec: 4_200_000,
    oddsPercent: 17,
    biome: 'Nutcracker Kingdom',
    era: 'Update 17 Christmas',
    sourceLabel: 'Kingdom Guard',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'stars',
    shellPrimary: '#92400E',
    shellSecondary: '#FBBF24',
  },
  {
    id: 'nutcracker-royal-swan',
    name: 'Royal Swan',
    rarity: 'Cosmic',
    incomePerSec: 85_000_000,
    oddsPercent: 6.5,
    biome: 'Nutcracker Kingdom',
    era: 'Update 17 Christmas',
    sourceLabel: 'Kingdom Guard',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'crown',
    shellPrimary: '#E2E8F0',
    shellSecondary: '#38BDF8',
  },
  {
    id: 'nutcracker-brass-automaton',
    name: 'Brass Automaton',
    rarity: 'Secret',
    incomePerSec: 2_100_000_000,
    oddsPercent: 1.3,
    biome: 'Nutcracker Kingdom',
    era: 'Update 17 Christmas',
    sourceLabel: 'Kingdom Guard',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'cracks',
    shellPrimary: '#B45309',
    shellSecondary: '#2DD4BF',
  },
  {
    id: 'nutcracker-sugarplum-sovereign',
    name: 'Sugarplum Sovereign',
    rarity: 'Eternal',
    incomePerSec: 6_800_000_000,
    oddsPercent: 0.2,
    biome: 'Nutcracker Kingdom',
    era: 'Update 17 Christmas',
    sourceLabel: 'Kingdom Vault',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'crown',
    shellPrimary: '#7E22CE',
    shellSecondary: '#FDE047',
  },

  // Krampus Castle
  {
    id: 'krampus-coal-imp',
    name: 'Coal Imp',
    rarity: 'Mythic',
    incomePerSec: 6_500_000,
    oddsPercent: 42,
    biome: 'Krampus Castle',
    era: 'Update 17 Christmas',
    sourceLabel: 'Castle Gate',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'cracks',
    shellPrimary: '#1E293B',
    shellSecondary: '#F97316',
  },
  {
    id: 'krampus-chainbound-hound',
    name: 'Chainbound Hound',
    rarity: 'Cosmic',
    incomePerSec: 140_000_000,
    oddsPercent: 36,
    biome: 'Krampus Castle',
    era: 'Update 17 Christmas',
    sourceLabel: 'Castle Gate',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'cracks',
    shellPrimary: '#312E81',
    shellSecondary: '#94A3B8',
  },
  {
    id: 'krampus-frostbite',
    name: 'Frostbite',
    rarity: 'Secret',
    incomePerSec: 3_400_000_000,
    oddsPercent: 18.5,
    biome: 'Krampus Castle',
    era: 'Update 17 Christmas',
    sourceLabel: 'Castle Throne',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'frost',
    shellPrimary: '#0C4A6E',
    shellSecondary: '#F43F5E',
  },
  {
    id: 'krampus-herald',
    name: 'Krampus Herald',
    rarity: 'Eternal',
    incomePerSec: 9_500_000_000,
    oddsPercent: 3.2,
    biome: 'Krampus Castle',
    era: 'Update 17 Christmas',
    sourceLabel: 'Castle Throne',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'crown',
    shellPrimary: '#4C0519',
    shellSecondary: '#2DD4BF',
  },
  {
    id: 'krampus-the-abominable',
    name: 'The Abominable',
    rarity: 'Divine',
    incomePerSec: 22_000_000_000,
    oddsPercent: 0.3,
    biome: 'Krampus Castle',
    era: 'Update 17 Christmas',
    sourceLabel: 'Krampus Vault',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'crown',
    shellPrimary: '#1E1B4B',
    shellSecondary: '#FDE047',
  },

  // Milestone Divine
  {
    id: 'milestone-frosted-sovereign',
    name: 'Frosted Sovereign',
    rarity: 'Divine',
    incomePerSec: 27_000_000_000,
    oddsPercent: null,
    oddsLabel: '500,000 Cursed Bells',
    biome: 'Milestone Divine',
    era: 'Update 17 Christmas',
    sourceLabel: 'Christmas Milestone',
    isFeatured: true,
    updateTag: 'Update 17',
    pattern: 'crown',
    shellPrimary: '#0F172A',
    shellSecondary: '#7DD3FC',
    description: 'Apex Update 17 Divine unlocked at 500,000 Cursed Bells.',
  },

  // Event / Limited (Halloween & Seasonal Events)
  {
    id: 'event-pumpkin-phantom',
    name: 'Pumpkin Phantom',
    rarity: 'Epic',
    incomePerSec: 42_000,
    oddsPercent: 38,
    biome: 'Halloween Grove',
    era: 'Event / Limited',
    sourceLabel: 'Harvest Event',
    updateTag: 'Harvest Event',
    pattern: 'cracks',
    shellPrimary: '#C2410C',
    shellSecondary: '#FDE047',
  },
  {
    id: 'event-lantern-wisp',
    name: 'Lantern Wisp',
    rarity: 'Legendary',
    incomePerSec: 520_000,
    oddsPercent: 28,
    biome: 'Halloween Grove',
    era: 'Event / Limited',
    sourceLabel: 'Harvest Event',
    updateTag: 'Harvest Event',
    pattern: 'swirl',
    shellPrimary: '#7C2D12',
    shellSecondary: '#FB923C',
  },
  {
    id: 'event-reaper-drake',
    name: 'Reaper Drake',
    rarity: 'Secret',
    incomePerSec: 1_450_000_000,
    oddsPercent: 0.9,
    biome: 'Halloween Grove',
    era: 'Event / Limited',
    sourceLabel: 'Midnight Altar',
    updateTag: 'Harvest Event',
    pattern: 'cracks',
    shellPrimary: '#3B0764',
    shellSecondary: '#F43F5E',
  },
  {
    id: 'event-harvest-sovereign',
    name: 'Harvest Sovereign',
    rarity: 'Divine',
    incomePerSec: 15_500_000_000,
    oddsPercent: 0.08,
    biome: 'Halloween Grove',
    era: 'Event / Limited',
    sourceLabel: 'Harvest Altar',
    updateTag: 'Harvest Event',
    pattern: 'crown',
    shellPrimary: '#431407',
    shellSecondary: '#FBBF24',
  },

  // Classic Biomes
  { id: 'forest-sprout-chick', name: 'Sprout Chick', rarity: 'Common', incomePerSec: 5, oddsPercent: 52, biome: 'Forest', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'spots', shellPrimary: '#15803D', shellSecondary: '#BBF7D0' },
  { id: 'forest-mossy-finch', name: 'Mossy Finch', rarity: 'Uncommon', incomePerSec: 18, oddsPercent: 30, biome: 'Forest', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'vines', shellPrimary: '#166534', shellSecondary: '#86EFAC' },
  { id: 'forest-acorn-owl', name: 'Acorn Owl', rarity: 'Rare', incomePerSec: 95, oddsPercent: 14, biome: 'Forest', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'spots', shellPrimary: '#78350F', shellSecondary: '#FDE68A' },
  { id: 'forest-canopy-stag', name: 'Canopy Stag', rarity: 'Epic', incomePerSec: 750, oddsPercent: 3.5, biome: 'Forest', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'vines', shellPrimary: '#064E3B', shellSecondary: '#34D399' },
  { id: 'forest-elder-dryad', name: 'Elder Dryad', rarity: 'Secret', incomePerSec: 120_000_000, oddsPercent: 0.5, biome: 'Forest', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'vines', shellPrimary: '#065F46', shellSecondary: '#F43F5E' },

  { id: 'lake-pebble-duckling', name: 'Pebble Duckling', rarity: 'Common', incomePerSec: 12, oddsPercent: 50, biome: 'Lake', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'spots', shellPrimary: '#0284C7', shellSecondary: '#E0F2FE' },
  { id: 'lake-lily-frog', name: 'Lily Frog', rarity: 'Uncommon', incomePerSec: 45, oddsPercent: 31, biome: 'Lake', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'spots', shellPrimary: '#059669', shellSecondary: '#A7F3D0' },
  { id: 'lake-koi-spirit', name: 'Koi Spirit', rarity: 'Rare', incomePerSec: 240, oddsPercent: 14.5, biome: 'Lake', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'swirl', shellPrimary: '#EA580C', shellSecondary: '#F8FAFC' },
  { id: 'lake-tide-heron', name: 'Tide Heron', rarity: 'Epic', incomePerSec: 1_800, oddsPercent: 4, biome: 'Lake', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'stripes', shellPrimary: '#1E40AF', shellSecondary: '#7DD3FC' },
  { id: 'lake-sapphire-leviathan', name: 'Sapphire Leviathan', rarity: 'Cosmic', incomePerSec: 8_500_000, oddsPercent: 0.5, biome: 'Lake', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'swirl', shellPrimary: '#1E3A8A', shellSecondary: '#67E8F9' },

  { id: 'desert-sand-beetle', name: 'Sand Beetle', rarity: 'Common', incomePerSec: 30, oddsPercent: 48, biome: 'Desert', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'spots', shellPrimary: '#D97706', shellSecondary: '#FEF3C7' },
  { id: 'desert-cactus-gecko', name: 'Cactus Gecko', rarity: 'Uncommon', incomePerSec: 110, oddsPercent: 32, biome: 'Desert', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'stripes', shellPrimary: '#4D7C0F', shellSecondary: '#BEF264' },
  { id: 'desert-dune-scarab', name: 'Dune Scarab', rarity: 'Rare', incomePerSec: 650, oddsPercent: 15, biome: 'Desert', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'stars', shellPrimary: '#B45309', shellSecondary: '#38BDF8' },
  { id: 'desert-sun-sphinx', name: 'Sun Sphinx', rarity: 'Legendary', incomePerSec: 14_000, oddsPercent: 4.4, biome: 'Desert', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'crown', shellPrimary: '#A16207', shellSecondary: '#FDE047' },
  { id: 'desert-pharaoh-relic', name: 'Pharaoh Relic', rarity: 'Secret', incomePerSec: 280_000_000, oddsPercent: 0.6, biome: 'Desert', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'crown', shellPrimary: '#78350F', shellSecondary: '#F43F5E' },

  { id: 'jungle-vine-monkey', name: 'Vine Monkey', rarity: 'Uncommon', incomePerSec: 180, oddsPercent: 45, biome: 'Jungle', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'vines', shellPrimary: '#15803D', shellSecondary: '#FBBF24' },
  { id: 'jungle-toucan-spark', name: 'Toucan Spark', rarity: 'Rare', incomePerSec: 1_200, oddsPercent: 34, biome: 'Jungle', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'stripes', shellPrimary: '#0F172A', shellSecondary: '#FB923C' },
  { id: 'jungle-emerald-panther', name: 'Emerald Panther', rarity: 'Epic', incomePerSec: 8_500, oddsPercent: 15, biome: 'Jungle', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'spots', shellPrimary: '#064E3B', shellSecondary: '#10B981' },
  { id: 'jungle-temple-idol', name: 'Temple Idol', rarity: 'Mythic', incomePerSec: 95_000, oddsPercent: 5.2, biome: 'Jungle', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'vines', shellPrimary: '#365314', shellSecondary: '#FACC15' },
  { id: 'jungle-overgrown-titan', name: 'Overgrown Titan', rarity: 'Eternal', incomePerSec: 1_800_000_000, oddsPercent: 0.8, biome: 'Jungle', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'vines', shellPrimary: '#022C22', shellSecondary: '#2DD4BF' },

  { id: 'snow-frost-hare', name: 'Frost Hare', rarity: 'Uncommon', incomePerSec: 320, oddsPercent: 44, biome: 'Snow', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'frost', shellPrimary: '#BAE6FD', shellSecondary: '#F8FAFC' },
  { id: 'snow-glacier-penguin', name: 'Glacier Penguin', rarity: 'Rare', incomePerSec: 2_200, oddsPercent: 33, biome: 'Snow', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'frost', shellPrimary: '#1E293B', shellSecondary: '#7DD3FC' },
  { id: 'snow-tundra-wolf', name: 'Tundra Wolf', rarity: 'Epic', incomePerSec: 16_000, oddsPercent: 16, biome: 'Snow', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'cracks', shellPrimary: '#475569', shellSecondary: '#E0F2FE' },
  { id: 'snow-blizzard-yeti', name: 'Blizzard Yeti', rarity: 'Legendary', incomePerSec: 110_000, oddsPercent: 6, biome: 'Snow', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'frost', shellPrimary: '#0369A1', shellSecondary: '#F8FAFC' },
  { id: 'snow-aurora-phoenix', name: 'Aurora Phoenix', rarity: 'Divine', incomePerSec: 11_000_000_000, oddsPercent: 1, biome: 'Snow', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'crown', shellPrimary: '#0F766E', shellSecondary: '#FDE047' },

  { id: 'volcano-ember-crab', name: 'Ember Crab', rarity: 'Rare', incomePerSec: 3_800, oddsPercent: 42, biome: 'Volcano', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'cracks', shellPrimary: '#991B1B', shellSecondary: '#FB923C' },
  { id: 'volcano-magma-salamander', name: 'Magma Salamander', rarity: 'Epic', incomePerSec: 28_000, oddsPercent: 34, biome: 'Volcano', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'spots', shellPrimary: '#7F1D1D', shellSecondary: '#FACC15' },
  { id: 'volcano-obsidian-drake', name: 'Obsidian Drake', rarity: 'Legendary', incomePerSec: 190_000, oddsPercent: 16.5, biome: 'Volcano', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'cracks', shellPrimary: '#18181B', shellSecondary: '#F97316' },
  { id: 'volcano-caldera-wyrm', name: 'Caldera Wyrm', rarity: 'Mythic', incomePerSec: 920_000, oddsPercent: 6.5, biome: 'Volcano', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'swirl', shellPrimary: '#B91C1C', shellSecondary: '#FDE047' },
  { id: 'volcano-core-infernal', name: 'Core Infernal', rarity: 'Secret', incomePerSec: 740_000_000, oddsPercent: 1, biome: 'Volcano', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'cracks', shellPrimary: '#450A0A', shellSecondary: '#FB7185' },

  { id: 'abyss-trench-angler', name: 'Trench Angler', rarity: 'Epic', incomePerSec: 52_000, oddsPercent: 43, biome: 'Abyss Ocean', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'stars', shellPrimary: '#0F172A', shellSecondary: '#38BDF8' },
  { id: 'abyss-biolume-squid', name: 'Biolume Squid', rarity: 'Legendary', incomePerSec: 380_000, oddsPercent: 33, biome: 'Abyss Ocean', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'swirl', shellPrimary: '#1E1B4B', shellSecondary: '#2DD4BF' },
  { id: 'abyss-kraken-spawn', name: 'Kraken Spawn', rarity: 'Mythic', incomePerSec: 2_100_000, oddsPercent: 16, biome: 'Abyss Ocean', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'swirl', shellPrimary: '#312E81', shellSecondary: '#FB7185' },
  { id: 'abyss-nautilus', name: 'Abyssal Nautilus', rarity: 'Cosmic', incomePerSec: 58_000_000, oddsPercent: 6.8, biome: 'Abyss Ocean', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'swirl', shellPrimary: '#0C4A6E', shellSecondary: '#67E8F9' },
  { id: 'abyss-deep-sovereign', name: 'Deep Sovereign', rarity: 'Eternal', incomePerSec: 3_200_000_000, oddsPercent: 1.2, biome: 'Abyss Ocean', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'crown', shellPrimary: '#090D16', shellSecondary: '#2DD4BF' },

  { id: 'dino-amber-raptor', name: 'Amber Raptor', rarity: 'Legendary', incomePerSec: 540_000, oddsPercent: 44, biome: 'Dino', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'cracks', shellPrimary: '#B45309', shellSecondary: '#FDE047' },
  { id: 'dino-tar-triceratops', name: 'Tar Triceratops', rarity: 'Mythic', incomePerSec: 3_400_000, oddsPercent: 32, biome: 'Dino', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'spots', shellPrimary: '#27272A', shellSecondary: '#FB7185' },
  { id: 'dino-meteor-pterodactyl', name: 'Meteor Pterodactyl', rarity: 'Cosmic', incomePerSec: 92_000_000, oddsPercent: 17, biome: 'Dino', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'stars', shellPrimary: '#7C2D12', shellSecondary: '#67E8F9' },
  { id: 'dino-bone-rex', name: 'Bone Rex', rarity: 'Secret', incomePerSec: 1_600_000_000, oddsPercent: 6, biome: 'Dino', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'cracks', shellPrimary: '#E2E8F0', shellSecondary: '#F43F5E' },
  { id: 'dino-primeval-apex', name: 'Primeval Apex', rarity: 'Divine', incomePerSec: 14_000_000_000, oddsPercent: 1, biome: 'Dino', era: 'Classic Biomes', updateTag: 'Classic', pattern: 'crown', shellPrimary: '#3F6212', shellSecondary: '#FDE047' },

  { id: 'cosmic-starlight-wisp', name: 'Starlight Wisp', rarity: 'Mythic', incomePerSec: 5_800_000, oddsPercent: 45, biome: 'Cosmic', era: 'Update 16', updateTag: 'Update 16', pattern: 'stars', shellPrimary: '#312E81', shellSecondary: '#F472B6' } as unknown as EggEntry,
  { id: 'cosmic-nebula-manta', name: 'Nebula Manta', rarity: 'Cosmic', incomePerSec: 165_000_000, oddsPercent: 34, biome: 'Cosmic', era: 'Classic Biomes', updateTag: 'Update 16', pattern: 'swirl', shellPrimary: '#4C1D95', shellSecondary: '#67E8F9' },
  { id: 'cosmic-pulsar-sentinel', name: 'Pulsar Sentinel', rarity: 'Secret', incomePerSec: 2_800_000_000, oddsPercent: 15, biome: 'Cosmic', era: 'Classic Biomes', updateTag: 'Update 16', pattern: 'stars', shellPrimary: '#1E1B4B', shellSecondary: '#F43F5E' },
  { id: 'cosmic-singularity-wyrm', name: 'Singularity Wyrm', rarity: 'Eternal', incomePerSec: 8_200_000_000, oddsPercent: 5, biome: 'Cosmic', era: 'Classic Biomes', updateTag: 'Update 16', pattern: 'swirl', shellPrimary: '#09090B', shellSecondary: '#2DD4BF' },
  { id: 'cosmic-astral-architect', name: 'Astral Architect', rarity: 'Divine', incomePerSec: 19_500_000_000, oddsPercent: 1, biome: 'Cosmic', era: 'Classic Biomes', updateTag: 'Update 16', pattern: 'crown', shellPrimary: '#1E1B4B', shellSecondary: '#FDE047' },
];

// Normalize Cosmic Starlight Wisp era safely without cast issues
INITIAL_EGGS.forEach((egg) => {
  if (!(['Update 17 Christmas', 'Event / Limited', 'Classic Biomes'] as string[]).includes(egg.era)) {
    egg.era = 'Classic Biomes';
  }
});

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

export const INITIAL_SPAWNS: SpawnEventEntry[] = [
  {
    id: 'spn-1',
    eggId: 'milestone-frosted-sovereign',
    eggName: 'Frosted Sovereign',
    rarity: 'Divine',
    mutationName: 'Frosted Cursed',
    multiplier: 5,
    modifiedIncomePerSec: 135_000_000_000,
    biome: 'Milestone Divine',
    spawnLocation: 'Christmas Square Milestone Altar',
    serverLabel: 'Server #412',
    timestamp: hoursAgoIso(1.4),
    source: 'radar',
  },
  {
    id: 'spn-2',
    eggId: 'xmas-village-fractal-frost',
    eggName: 'Fractal Frost',
    rarity: 'Divine',
    mutationName: 'Candycane',
    multiplier: 3,
    modifiedIncomePerSec: 48_000_000_000,
    biome: 'Christmas Village',
    spawnLocation: 'Christmas Village Clocktower',
    serverLabel: 'Server #109',
    timestamp: hoursAgoIso(3.2),
    source: 'radar',
  },
  {
    id: 'spn-3',
    eggId: 'xmas-crate-tree-spirit',
    eggName: 'Tree Spirit',
    rarity: 'Eternal',
    mutationName: 'Vine',
    multiplier: 4,
    modifiedIncomePerSec: 16_000_000_000,
    biome: 'Christmas Crate Egg',
    spawnLocation: 'Christmas Crate Pedestal',
    serverLabel: 'Server #874',
    timestamp: hoursAgoIso(6.5),
    source: 'radar',
  },
  {
    id: 'spn-4',
    eggId: 'xmas-village-pinecrest-turtle',
    eggName: 'Pinecrest Turtle',
    rarity: 'Eternal',
    mutationName: 'Normal',
    multiplier: 1,
    modifiedIncomePerSec: 4_000_000_000,
    biome: 'Christmas Village',
    spawnLocation: 'Frozen Pond Dock',
    serverLabel: 'Server #219',
    timestamp: hoursAgoIso(11.1),
    source: 'radar',
  },
  {
    id: 'spn-5',
    eggId: 'xmas-village-borealis-jellyfish',
    eggName: 'Borealis Jellyfish',
    rarity: 'Secret',
    mutationName: 'Diamond',
    multiplier: 2,
    modifiedIncomePerSec: 1_800_000_000,
    biome: 'Christmas Village',
    spawnLocation: 'Aurora Ridge Overlook',
    serverLabel: 'Server #503',
    timestamp: hoursAgoIso(17.8),
    source: 'radar',
  },
  {
    id: 'spn-6',
    eggId: 'xmas-crate-wicked-tinsel',
    eggName: 'Wicked Tinsel',
    rarity: 'Secret',
    mutationName: 'Rainbow',
    multiplier: 2.5,
    modifiedIncomePerSec: 1_375_000_000,
    biome: 'Christmas Crate Egg',
    spawnLocation: 'Christmas Crate Pedestal',
    serverLabel: 'Server #664',
    timestamp: hoursAgoIso(22.5),
    source: 'radar',
  },
  {
    id: 'spn-7',
    eggId: 'krampus-the-abominable',
    eggName: 'The Abominable',
    rarity: 'Divine',
    mutationName: 'Golden',
    multiplier: 1.5,
    modifiedIncomePerSec: 33_000_000_000,
    biome: 'Krampus Castle',
    spawnLocation: 'Krampus Castle Throne Vault',
    serverLabel: 'Server #018',
    timestamp: hoursAgoIso(38),
    source: 'radar',
  },
  {
    id: 'spn-8',
    eggId: 'krampus-frostbite',
    eggName: 'Frostbite',
    rarity: 'Secret',
    mutationName: 'Candycane',
    multiplier: 3,
    modifiedIncomePerSec: 10_200_000_000,
    biome: 'Krampus Castle',
    spawnLocation: 'Mines Elevator Depth 3',
    serverLabel: 'Server #331',
    timestamp: hoursAgoIso(56),
    source: 'radar',
  },
  {
    id: 'spn-9',
    eggId: 'xmas-village-fractal-frost',
    eggName: 'Fractal Frost',
    rarity: 'Divine',
    mutationName: 'Normal',
    multiplier: 1,
    modifiedIncomePerSec: 16_000_000_000,
    biome: 'Christmas Village',
    spawnLocation: 'Christmas Village Fountain',
    serverLabel: 'Server #740',
    timestamp: hoursAgoIso(112),
    source: 'radar',
  },
  {
    id: 'spn-10',
    eggId: 'milestone-frosted-sovereign',
    eggName: 'Frosted Sovereign',
    rarity: 'Divine',
    mutationName: 'Candycane',
    multiplier: 3,
    modifiedIncomePerSec: 81_000_000_000,
    biome: 'Milestone Divine',
    spawnLocation: 'Christmas Square Milestone Altar',
    serverLabel: 'Server #905',
    timestamp: hoursAgoIso(196),
    source: 'radar',
  },
  {
    id: 'spn-11',
    eggId: 'xmas-crate-tree-spirit',
    eggName: 'Tree Spirit',
    rarity: 'Eternal',
    mutationName: 'Golden',
    multiplier: 1.5,
    modifiedIncomePerSec: 6_000_000_000,
    biome: 'Christmas Crate Egg',
    spawnLocation: 'Christmas Crate Pedestal',
    serverLabel: 'Server #147',
    timestamp: hoursAgoIso(360),
    source: 'radar',
  },
  {
    id: 'spn-12',
    eggId: 'xmas-village-borealis-jellyfish',
    eggName: 'Borealis Jellyfish',
    rarity: 'Secret',
    mutationName: 'Vine',
    multiplier: 4,
    modifiedIncomePerSec: 3_600_000_000,
    biome: 'Christmas Village',
    spawnLocation: 'Christmas Village Fountain',
    serverLabel: 'Server #288',
    timestamp: hoursAgoIso(520),
    source: 'radar',
  },
];

export const INITIAL_PATCH_NOTES: PatchNoteEntry[] = [
  {
    id: 'patch-u17',
    version: 'Update 17',
    title: 'Christmas World & Krampus Castle',
    publishedAt: '2026-12-14T15:00:00Z',
    themeId: 'christmas-world',
    highlights: [
      'Added Christmas Village, Candycane Forest, Nutcracker Kingdom, and Krampus Castle biomes.',
      'Introduced Christmas Crate Egg (1,500 Cursed Bells) featuring Wicked Tinsel ($550M/s) and Tree Spirit ($4B/s).',
      'Added 500,000 Cursed Bells milestone reward: Frosted Sovereign (Divine, $27B/s).',
      'Christmas Mines Elevator departs every 30 minutes at :00 and :30 past the hour.',
    ],
  },
  {
    id: 'patch-u16',
    version: 'Update 16',
    title: 'Cosmic Expansion & Vine Mutations',
    publishedAt: '2026-11-28T16:00:00Z',
    themeId: 'classic-forest',
    highlights: [
      'Added Astral Architect ($19.5B/s) and Singularity Wyrm ($8.2B/s) to the Cosmic Biome.',
      'Enabled Vine (4x) and Celestial Void (6x) rare event mutations.',
      'Balanced Secret and Eternal drop tables across Dino and Abyss Ocean.',
    ],
  },
];

export const DEFAULT_GAME_CONFIG: GameConfigState = {
  activeThemeId: 'christmas-world',
  updateVersion: 'Update 17',
  updateTitle: 'Christmas World',
  countdownTitle: 'Trading Opens — Dec 19, 15:00 UTC',
  countdownTargetIso: '2026-12-19T15:00:00Z',
  robloxUniverseId: '',
  lastKnownRobloxUpdated: null,
  updateDetected: false,
  detectedRobloxUpdatedAt: null,
  featuredMilestoneGoal: 500_000,
  featuredMilestoneEggId: 'milestone-frosted-sovereign',
  lastSyncedAt: new Date().toISOString(),
  eggs: INITIAL_EGGS,
  patchNotes: INITIAL_PATCH_NOTES,
};

export function formatMoneyPerSec(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '$0/s';
  if (value >= 1e12) return `$${(value / 1e12).toFixed(2).replace(/\.00$/, '')}T/s`;
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2).replace(/\.00$/, '')}B/s`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2).replace(/\.00$/, '')}M/s`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(1).replace(/\.0$/, '')}K/s`;
  return `$${Math.round(value)}/s`;
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toLocaleString('en-US');
}
