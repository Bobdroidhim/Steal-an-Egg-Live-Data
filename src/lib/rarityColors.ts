const RARITY_COLOR_MAP: Record<string, string> = {
  Common: '#CBD5E1',
  Uncommon: '#4ADE80',
  Rare: '#38BDF8',
  Epic: '#C084FC',
  Legendary: '#FBBF24',
  Mythic: '#FB7185',
  Cosmic: '#67E8F9',
  Secret: '#F43F5E',
  Eternal: '#2DD4BF',
  Divine: '#FDE047',
  Brainrot: '#FB923C',
  Monster: '#A3E635',
  Event: '#F472B6',
  Limited: '#F472B6',
  Exclusive: '#38BDF8',
  Celestial: '#818CF8',
  Exotic: '#2DD4BF',
};

export function getRarityColor(rarity: string): string {
  return RARITY_COLOR_MAP[rarity] || '#94A3B8';
}
