import { useMemo, useState } from 'react';
import { Check, Search, SlidersHorizontal } from 'lucide-react';
import {
  BIOME_ORDER,
  formatMoneyPerSec,
  RARITIES,
  RARITY_STYLES,
  type EggEntry,
  type Rarity,
} from '../shared/eggData';
import { EggVisual } from './EggVisual';

interface EggIndexSectionProps {
  eggs: EggEntry[];
  ownedEggIds: string[];
  hatchTotals: Record<string, number>;
  onToggleOwned: (eggId: string) => void;
  onSelectForCustomizer: (eggId: string) => void;
}

type SortMode = 'income-desc' | 'rarity-desc' | 'odds-asc' | 'name-asc';

export function EggIndexSection({
  eggs,
  ownedEggIds,
  hatchTotals,
  onToggleOwned,
  onSelectForCustomizer,
}: EggIndexSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRarity, setSelectedRarity] = useState<Rarity | 'All'>('All');
  const [selectedBiome, setSelectedBiome] = useState<string>('All');
  const [onlyUpdate17, setOnlyUpdate17] = useState<boolean>(false);
  const [sortMode, setSortMode] = useState<SortMode>('income-desc');

  const availableBiomes = useMemo(() => {
    const present = new Set(eggs.map((e) => e.biome));
    const ordered = BIOME_ORDER.filter((b) => present.has(b));
    const extras = Array.from(present).filter(
      (b) => !(BIOME_ORDER as readonly string[]).includes(b)
    );
    return [...ordered, ...extras];
  }, [eggs]);

  const filteredEggs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = eggs.filter((egg) => {
      if (onlyUpdate17 && egg.updateTag !== 'Update 17' && !egg.isFeatured) {
        return false;
      }
      if (selectedRarity !== 'All' && egg.rarity !== selectedRarity) {
        return false;
      }
      if (selectedBiome !== 'All' && egg.biome !== selectedBiome) {
        return false;
      }
      if (
        q &&
        !egg.name.toLowerCase().includes(q) &&
        !egg.biome.toLowerCase().includes(q) &&
        !egg.rarity.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const rarityRank = (r: Rarity) => RARITIES.indexOf(r);

    return [...list].sort((a, b) => {
      switch (sortMode) {
        case 'income-desc':
          return b.incomePerSec - a.incomePerSec;
        case 'rarity-desc':
          return rarityRank(b.rarity) - rarityRank(a.rarity) || b.incomePerSec - a.incomePerSec;
        case 'odds-asc': {
          const oa = a.oddsPercent ?? 999;
          const ob = b.oddsPercent ?? 999;
          return oa - ob;
        }
        case 'name-asc':
          return a.name.localeCompare(b.name);
      }
    });
  }, [eggs, searchQuery, selectedRarity, selectedBiome, onlyUpdate17, sortMode]);

  const ownedSet = useMemo(() => new Set(ownedEggIds), [ownedEggIds]);

  return (
    <section id="index" className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)]">
            Complete Biome & Rarity Compendium · {eggs.length} Indexed Eggs
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1 text-balance">
            Egg & Pet Index
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-mono-tabular">
          <span>
            Owned: {ownedEggIds.length} / {eggs.length}
          </span>
          <span aria-hidden="true">·</span>
          <span>Showing {filteredEggs.length}</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-surface rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search egg, biome, or rarity..."
              aria-label="Search egg index"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/65 py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedBiome}
              onChange={(e) => setSelectedBiome(e.target.value)}
              aria-label="Filter by biome"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/65 px-3 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="All">All Biomes ({availableBiomes.length})</option>
              {availableBiomes.map((biome) => (
                <option key={biome} value={biome}>
                  {biome}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort eggs"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/65 px-3 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="income-desc">Highest $/s</option>
              <option value="rarity-desc">Highest Rarity</option>
              <option value="odds-asc">Rarest Odds %</option>
              <option value="name-asc">Name A–Z</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center">
            <button
              type="button"
              onClick={() => setOnlyUpdate17((v) => !v)}
              className={`w-full rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                onlyUpdate17
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {onlyUpdate17 ? 'Update 17 Only' : 'All Updates'}
            </button>
          </div>
        </div>

        {/* Rarity Segmented Filter Controls */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setSelectedRarity('All')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              selectedRarity === 'All'
                ? 'bg-white/15 text-[var(--text-primary)] border border-white/25'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            All Rarities
          </button>
          {RARITIES.map((rarity) => {
            const style = RARITY_STYLES[rarity];
            const active = selectedRarity === rarity;
            return (
              <button
                key={rarity}
                type="button"
                onClick={() => setSelectedRarity(rarity)}
                className="rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  color: active ? style.color : 'var(--text-secondary)',
                  backgroundColor: active ? style.bg : 'transparent',
                  border: active
                    ? `1px solid ${style.border}`
                    : '1px solid transparent',
                }}
              >
                {rarity}
              </button>
            );
          })}
        </div>
      </div>

      {/* Egg Cards Grid */}
      {filteredEggs.length === 0 ? (
        <div className="glass-surface rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">
            No eggs match your current rarity, biome, or search filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedRarity('All');
              setSelectedBiome('All');
              setOnlyUpdate17(false);
            }}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEggs.map((egg) => {
            const rarityStyle = RARITY_STYLES[egg.rarity];
            const isOwned = ownedSet.has(egg.id);
            const loggedCount = hatchTotals[egg.id] || 0;

            return (
              <article
                key={egg.id}
                className="glass-surface rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[var(--border-strong)]"
                style={{
                  borderTopColor: rarityStyle.border,
                }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start gap-3.5">
                    <EggVisual egg={egg} size="sm" className="mt-1" />
                    <div className="min-w-0 flex-1 space-y-2">
                      {/* Quiet 1-line unboxed metadata kicker */}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 min-w-0 text-[var(--text-muted)]">
                          <span
                            className="font-semibold shrink-0"
                            style={{ color: rarityStyle.color }}
                          >
                            {egg.rarity}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{egg.biome}</span>
                        </div>
                        <span className="font-mono-tabular text-[11px] text-[var(--text-muted)] shrink-0">
                          {egg.updateTag}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] truncate">
                          {egg.name}
                        </h3>
                        <span className="font-mono-tabular text-base font-semibold text-[var(--accent-primary)] shrink-0">
                          {formatMoneyPerSec(egg.incomePerSec)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                    <span className="font-mono-tabular">
                      Odds:{' '}
                      {egg.oddsPercent !== null
                        ? `${egg.oddsPercent}%`
                        : egg.oddsLabel || 'Special'}
                    </span>
                    {egg.sourceLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{egg.sourceLabel}</span>
                      </>
                    )}
                    {loggedCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-[var(--text-muted)]">
                          {loggedCount} logged
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                  <button
                    type="button"
                    onClick={() => onToggleOwned(egg.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isOwned
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {isOwned ? 'Owned in Index' : 'Mark Owned'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectForCustomizer(egg.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Mutate & Calc
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
