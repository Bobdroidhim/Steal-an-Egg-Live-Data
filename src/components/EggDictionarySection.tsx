import { useMemo, useState } from 'react';
import { BookOpen, Check, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  formatMoneyPerSec,
  MUTATIONS,
  RARITIES,
  RARITY_STYLES,
  type EggEntry,
  type EggEra,
  type Rarity,
} from '../shared/eggData';
import { EggVisual } from './EggVisual';

interface EggDictionarySectionProps {
  eggs: EggEntry[];
  ownedEggIds: string[];
  onToggleOwned: (eggId: string) => void;
  onSelectForCustomizer: (eggId: string) => void;
}

const ERA_FILTERS: Array<'All Updates' | EggEra> = [
  'All Updates',
  'Update 17 Christmas',
  'Event / Limited',
  'Classic Biomes',
];

export function EggDictionarySection({
  eggs,
  ownedEggIds,
  onToggleOwned,
  onSelectForCustomizer,
}: EggDictionarySectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEra, setSelectedEra] = useState<'All Updates' | EggEra>(
    'All Updates'
  );
  const [selectedRarity, setSelectedRarity] = useState<Rarity | 'All'>('All');
  const [inspectedEgg, setInspectedEgg] = useState<EggEntry | null>(null);
  const [previewMutation, setPreviewMutation] = useState<string>('Normal');

  const ownedSet = useMemo(() => new Set(ownedEggIds), [ownedEggIds]);

  const eraCounts = useMemo(() => {
    const counts: Record<string, number> = {
      'All Updates': eggs.length,
      'Update 17 Christmas': 0,
      'Event / Limited': 0,
      'Classic Biomes': 0,
    };
    for (const egg of eggs) {
      counts[egg.era] = (counts[egg.era] || 0) + 1;
    }
    return counts;
  }, [eggs]);

  const filteredEggs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return eggs
      .filter((egg) => {
        if (selectedEra !== 'All Updates' && egg.era !== selectedEra) {
          return false;
        }
        if (selectedRarity !== 'All' && egg.rarity !== selectedRarity) {
          return false;
        }
        if (
          q &&
          !egg.name.toLowerCase().includes(q) &&
          !egg.biome.toLowerCase().includes(q) &&
          !egg.era.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ra = RARITIES.indexOf(a.rarity);
        const rb = RARITIES.indexOf(b.rarity);
        if (rb !== ra) return rb - ra;
        return b.incomePerSec - a.incomePerSec;
      });
  }, [eggs, searchQuery, selectedEra, selectedRarity]);

  const openInspection = (egg: EggEntry) => {
    setPreviewMutation('Normal');
    setInspectedEgg(egg);
  };

  return (
    <section
      id="dictionary"
      className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)]">
            Complete Encyclopedia · Every Era & Biome
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1 text-balance">
            Egg Dictionary
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-mono-tabular">
          <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
          <span>{filteredEggs.length} of {eggs.length} Eggs Indexed</span>
        </div>
      </div>

      {/* Dictionary Search & Era / Rarity Filters */}
      <div className="glass-surface rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any egg ever released by name or biome..."
              aria-label="Search Egg Dictionary"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/65 py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="lg:col-span-7 flex flex-wrap items-center gap-1.5">
            {ERA_FILTERS.map((era) => {
              const active = selectedEra === era;
              return (
                <button
                  key={era}
                  type="button"
                  onClick={() => setSelectedEra(era)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)] font-semibold'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {era} ({eraCounts[era] || 0})
                </button>
              );
            })}
          </div>
        </div>

        {/* Rarity Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-hairline)] pt-3">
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
            const rStyle = RARITY_STYLES[rarity];
            const active = selectedRarity === rarity;
            return (
              <button
                key={rarity}
                type="button"
                onClick={() => setSelectedRarity(rarity)}
                className="rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  color: active ? rStyle.color : 'var(--text-secondary)',
                  backgroundColor: active ? rStyle.bg : 'transparent',
                  border: active
                    ? `1px solid ${rStyle.border}`
                    : '1px solid transparent',
                }}
              >
                {rarity}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dictionary Grid */}
      {filteredEggs.length === 0 ? (
        <div className="glass-surface rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">
            No eggs matched your Egg Dictionary search.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedEra('All Updates');
              setSelectedRarity('All');
            }}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            Show All Eggs
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEggs.map((egg) => {
            const rStyle = RARITY_STYLES[egg.rarity];
            const isOwned = ownedSet.has(egg.id);

            return (
              <article
                key={egg.id}
                className="glass-surface rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="flex items-start gap-4">
                  <EggVisual egg={egg} size="md" />

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className="font-semibold truncate"
                        style={{ color: rStyle.color }}
                      >
                        {egg.rarity}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[var(--text-muted)] shrink-0">
                        {egg.updateTag}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] truncate">
                      {egg.name}
                    </h3>

                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {egg.biome} · {egg.era}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 font-mono-tabular text-xs">
                      <span className="text-[var(--accent-primary)] font-semibold">
                        {formatMoneyPerSec(egg.incomePerSec)}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {egg.oddsPercent !== null
                          ? `${egg.oddsPercent}% odds`
                          : egg.oddsLabel || 'Special'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                  <button
                    type="button"
                    onClick={() => openInspection(egg)}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
                  >
                    Inspect Values
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleOwned(egg.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isOwned
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {isOwned ? 'Owned' : 'Collect'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detailed Egg Inspection Modal */}
      {inspectedEgg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-egg-title"
        >
          <div className="glass-elevated w-full max-w-2xl rounded-2xl p-6 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div className="flex items-center gap-4">
                <EggVisual
                  egg={inspectedEgg}
                  mutationName={previewMutation}
                  size="lg"
                />
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className="font-semibold"
                      style={{ color: RARITY_STYLES[inspectedEgg.rarity].color }}
                    >
                      {inspectedEgg.rarity}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-secondary)]">
                      {inspectedEgg.biome}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-muted)]">
                      {inspectedEgg.era}
                    </span>
                  </div>
                  <h3
                    id="inspect-egg-title"
                    className="font-display text-2xl font-semibold text-[var(--text-primary)] mt-1"
                  >
                    {previewMutation !== 'Normal' ? `${previewMutation} ` : ''}
                    {inspectedEgg.name}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {inspectedEgg.description ||
                      `Released in ${inspectedEgg.updateTag} · ${
                        inspectedEgg.sourceLabel || inspectedEgg.biome
                      }.`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectedEgg(null)}
                aria-label="Close egg inspection"
                className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Key Base Stats */}
            <div className="grid grid-cols-3 gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <span className="text-xs text-[var(--text-muted)] block">
                  Base $/s
                </span>
                <span className="font-mono-tabular text-lg font-semibold text-[var(--accent-primary)]">
                  {formatMoneyPerSec(inspectedEgg.incomePerSec)}
                </span>
              </div>
              <div>
                <span className="text-xs text-[var(--text-muted)] block">
                  Hatch / Drop Odds
                </span>
                <span className="font-mono-tabular text-lg font-semibold text-[var(--text-primary)]">
                  {inspectedEgg.oddsPercent !== null
                    ? `${inspectedEgg.oddsPercent}%`
                    : inspectedEgg.oddsLabel || 'Milestone'}
                </span>
              </div>
              <div>
                <span className="text-xs text-[var(--text-muted)] block">
                  Origin Source
                </span>
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {inspectedEgg.sourceLabel || inspectedEgg.biome}
                </span>
              </div>
            </div>

            {/* Mutation Value Table */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  Mutation Value Table (Click row to preview shell)
                </span>
                <span className="text-[var(--text-muted)]">
                  Standard Size (1x)
                </span>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/75 text-[var(--text-muted)]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-medium">Mutation</th>
                      <th className="px-3.5 py-2.5 font-medium text-right">Mult</th>
                      <th className="px-3.5 py-2.5 font-medium text-right">Modified $/s</th>
                      <th className="px-3.5 py-2.5 font-medium text-right">Income / Hr</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {MUTATIONS.map((m) => {
                      const modIncome = inspectedEgg.incomePerSec * m.multiplier;
                      const isSelected = previewMutation === m.name;
                      return (
                        <tr
                          key={m.id}
                          onClick={() => setPreviewMutation(m.name)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-white/10'
                              : 'hover:bg-white/5'
                          }`}
                        >
                          <td className="px-3.5 py-2 font-medium" style={{ color: m.accentHex }}>
                            {m.name}
                          </td>
                          <td className="px-3.5 py-2 text-right font-mono-tabular text-[var(--text-secondary)]">
                            {m.multiplier}x
                          </td>
                          <td className="px-3.5 py-2 text-right font-mono-tabular font-semibold text-[var(--text-primary)]">
                            {formatMoneyPerSec(modIncome)}
                          </td>
                          <td className="px-3.5 py-2 text-right font-mono-tabular text-[var(--text-muted)]">
                            {formatMoneyPerSec(modIncome * 3600).replace('/s', '/hr')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  onSelectForCustomizer(inspectedEgg.id);
                  setInspectedEgg(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-contrast)',
                }}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Open in Mutation Customizer
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
