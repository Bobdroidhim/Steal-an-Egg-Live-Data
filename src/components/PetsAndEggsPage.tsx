import { useMemo, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { formatMoneyPerSec, type PetEggItem } from '../../worker/types';
import { getRarityColor } from '../lib/rarityColors';
import { MediaThumb } from './MediaThumb';

interface PetsAndEggsPageProps {
  items: PetEggItem[];
  ownedIds: string[];
  onToggleOwned: (id: string) => void;
}

type CardMode = 'pets' | 'eggs' | 'both';
type SortKey = 'income-desc' | 'income-asc' | 'name-asc';

export function PetsAndEggsPage({
  items,
  ownedIds,
  onToggleOwned,
}: PetsAndEggsPageProps) {
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<CardMode>('both');
  const [selectedRarity, setSelectedRarity] = useState<string>('All');
  const [selectedBiome, setSelectedBiome] = useState<string>('All');
  const [sortKey, setSortKey] = useState<SortKey>('income-desc');
  const [visibleLimit, setVisibleLimit] = useState(48);

  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);

  const rarities = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) set.add(item.rarity);
    return Array.from(set);
  }, [items]);

  const biomes = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) set.add(item.biome || 'Unknown');
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (selectedRarity !== 'All' && item.rarity !== selectedRarity) return false;
      if (selectedBiome !== 'All' && (item.biome || 'Unknown') !== selectedBiome) {
        return false;
      }
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.eggName.toLowerCase().includes(q) &&
        !item.biome.toLowerCase().includes(q) &&
        !item.rarity.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortKey === 'income-desc') {
        return (b.incomePerSec ?? -1) - (a.incomePerSec ?? -1);
      }
      if (sortKey === 'income-asc') {
        return (a.incomePerSec ?? 1e18) - (b.incomePerSec ?? 1e18);
      }
      return a.name.localeCompare(b.name);
    });
  }, [items, search, selectedRarity, selectedBiome, sortKey]);

  const visibleItems = filtered.slice(0, visibleLimit);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Pets & Eggs
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {filtered.length} matching items · Real pictures and stats from Fandom CC-BY-SA
          </p>
        </div>

        {/* Mode Toggle: Pets / Eggs / Both */}
        <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 self-start">
          {([
            { id: 'both', label: 'Pets & Eggs' },
            { id: 'pets', label: 'Pets Only' },
            { id: 'eggs', label: 'Eggs Only' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === opt.id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="surface-card rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleLimit(48);
              }}
              placeholder="Search pet, egg, rarity, or biome..."
              aria-label="Search pets and eggs"
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-slate-950/70 pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedBiome}
              onChange={(e) => {
                setSelectedBiome(e.target.value);
                setVisibleLimit(48);
              }}
              aria-label="Filter by biome"
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-slate-950/70 px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="All">All Biomes ({biomes.length})</option>
              {biomes.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              aria-label="Sort pets and eggs"
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-slate-950/70 px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="income-desc">Income: High to Low</option>
              <option value="income-asc">Income: Low to High</option>
              <option value="name-asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Rarity Horizontal Scroll Strip on Phones */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedRarity('All');
              setVisibleLimit(48);
            }}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              selectedRarity === 'All'
                ? 'bg-white/15 text-[var(--text-primary)] border border-white/25'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            All Rarities
          </button>
          {rarities.map((r) => {
            const color = getRarityColor(r);
            const active = selectedRarity === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setSelectedRarity(r);
                  setVisibleLimit(48);
                }}
                className="min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  color: active ? color : 'var(--text-secondary)',
                  backgroundColor: active ? 'rgba(255,255,255,0.08)' : 'transparent',
                  border: active
                    ? `1px solid ${color}`
                    : '1px solid transparent',
                }}
              >
                {r}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cards Grid */}
      {visibleItems.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">
            No pets or eggs match your current search or filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedRarity('All');
              setSelectedBiome('All');
            }}
            className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map((item) => {
              const rColor = getRarityColor(item.rarity);
              const isOwned = ownedSet.has(item.id);
              const showPet = mode === 'pets' || mode === 'both';
              const showEgg = mode === 'eggs' || mode === 'both';

              return (
                <article
                  key={item.id}
                  className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3.5"
                >
                  <div className="flex items-start gap-3.5">
                    {mode === 'both' && item.petImageUrl && item.eggImageUrl ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <MediaThumb
                          src={item.petImageUrl}
                          alt={item.name}
                          className="h-16 w-16"
                          placeholderLabel="No pet img"
                        />
                        <MediaThumb
                          src={item.eggImageUrl}
                          alt={item.eggName}
                          className="h-16 w-16"
                          placeholderLabel="No egg img"
                        />
                      </div>
                    ) : (
                      <MediaThumb
                        src={
                          mode === 'both'
                            ? item.petImageUrl || item.eggImageUrl
                            : showPet
                              ? item.petImageUrl
                              : item.eggImageUrl
                        }
                        alt={
                          mode === 'eggs'
                            ? item.eggName
                            : item.name
                        }
                        className="h-20 w-20 shrink-0"
                        placeholderLabel={
                          mode === 'eggs' ? 'No egg image' : 'No image'
                        }
                      />
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-semibold" style={{ color: rColor }}>
                        {item.rarity}
                      </div>
                      <h2 className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)] truncate">
                        {showEgg && !showPet ? item.eggName : item.name}
                      </h2>
                      <div className="text-xs text-[var(--text-secondary)] truncate">
                        Biome: {item.biome || 'Unknown'}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-0.5 text-xs font-mono-tabular">
                        <span className="font-semibold text-[var(--accent-primary)]">
                          {item.incomePerSec !== null
                            ? formatMoneyPerSec(item.incomePerSec)
                            : item.incomeText || 'Unknown'}
                        </span>
                        <span className="text-[var(--text-muted)]">
                          Chance: {item.hatchChance || 'Unknown'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                    <a
                      href={item.wikiUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Wiki Page
                    </a>

                    <button
                      type="button"
                      onClick={() => onToggleOwned(item.id)}
                      className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isOwned
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {isOwned ? (
                        <>
                          <Check className="h-4 w-4" />
                          In Collection
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" />
                          Add to Collection
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {filtered.length > visibleLimit && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + 48)}
                className="min-h-[48px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                Load More ({filtered.length - visibleLimit} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
