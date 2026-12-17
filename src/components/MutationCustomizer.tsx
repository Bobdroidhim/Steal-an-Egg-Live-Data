import { useMemo, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import {
  formatCompactNumber,
  formatMoneyPerSec,
  MUTATIONS,
  RARITY_STYLES,
  SIZE_TIERS,
  TRAIT_BONUSES,
  type EggEntry,
} from '../shared/eggData';
import { EggVisual } from './EggVisual';

export interface CustomBuildEntry {
  uid: string;
  eggId: string;
  eggName: string;
  rarity: EggEntry['rarity'];
  mutationName: string;
  sizeName: string;
  traitName: string;
  totalMultiplier: number;
  modifiedIncomePerSec: number;
}

interface MutationCustomizerProps {
  eggs: EggEntry[];
  selectedEggId: string;
  onSelectEggId: (id: string) => void;
  onAddCustomPet: (entry: CustomBuildEntry) => void;
}

export function MutationCustomizer({
  eggs,
  selectedEggId,
  onSelectEggId,
  onAddCustomPet,
}: MutationCustomizerProps) {
  const [highTierOnly, setHighTierOnly] = useState(true);
  const [mutationId, setMutationId] = useState('candycane');
  const [sizeId, setSizeId] = useState('giant');
  const [traitId, setTraitId] = useState('none');
  const [addedFeedback, setAddedFeedback] = useState(false);

  const selectableEggs = useMemo(() => {
    const filtered = highTierOnly
      ? eggs.filter((e) =>
          ['Secret', 'Eternal', 'Divine'].includes(e.rarity)
        )
      : eggs;
    return [...filtered].sort((a, b) => b.incomePerSec - a.incomePerSec);
  }, [eggs, highTierOnly]);

  const activeEgg = useMemo(() => {
    return (
      eggs.find((e) => e.id === selectedEggId) ||
      selectableEggs[0] ||
      eggs[0]
    );
  }, [eggs, selectableEggs, selectedEggId]);

  const activeMutation = useMemo(
    () => MUTATIONS.find((m) => m.id === mutationId) || MUTATIONS[0],
    [mutationId]
  );
  const activeSize = useMemo(
    () => SIZE_TIERS.find((s) => s.id === sizeId) || SIZE_TIERS[1],
    [sizeId]
  );
  const activeTrait = useMemo(
    () => TRAIT_BONUSES.find((t) => t.id === traitId) || TRAIT_BONUSES[0],
    [traitId]
  );

  const calculations = useMemo(() => {
    if (!activeEgg) {
      return {
        totalMultiplier: 1,
        incomePerSec: 0,
        incomePerMin: 0,
        incomePerHour: 0,
        tradeIndex: 0,
        tradeTier: 'Standard',
      };
    }
    const totalMultiplier =
      activeMutation.multiplier * activeSize.multiplier * activeTrait.multiplier;
    const incomePerSec = activeEgg.incomePerSec * totalMultiplier;
    const incomePerMin = incomePerSec * 60;
    const incomePerHour = incomePerSec * 3600;
    const rarityWeight = RARITY_STYLES[activeEgg.rarity].weight;
    const tradeIndex = Math.round(rarityWeight * totalMultiplier * 10);

    let tradeTier = 'Starter Trade';
    if (tradeIndex >= 250_000) tradeTier = 'Apex Collector Grails';
    else if (tradeIndex >= 60_000) tradeTier = 'High-Tier Divine / Eternal';
    else if (tradeIndex >= 12_000) tradeTier = 'Mid-High Secret Market';
    else if (tradeIndex >= 2_000) tradeTier = 'Core Event Trade';

    return {
      totalMultiplier,
      incomePerSec,
      incomePerMin,
      incomePerHour,
      tradeIndex,
      tradeTier,
    };
  }, [activeEgg, activeMutation, activeSize, activeTrait]);

  const handleAdd = () => {
    if (!activeEgg) return;
    onAddCustomPet({
      uid: `${activeEgg.id}-${mutationId}-${sizeId}-${Date.now()}`,
      eggId: activeEgg.id,
      eggName: activeEgg.name,
      rarity: activeEgg.rarity,
      mutationName: activeMutation.name,
      sizeName: activeSize.name,
      traitName: activeTrait.name,
      totalMultiplier: calculations.totalMultiplier,
      modifiedIncomePerSec: calculations.incomePerSec,
    });
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  if (!activeEgg) return null;

  const rarityStyle = RARITY_STYLES[activeEgg.rarity];

  return (
    <section id="customizer" className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)]">
            Secrets, Eternals & Divines Income Lab
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1 text-balance">
            Secrets & Vine Mutation Customizer
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setHighTierOnly((v) => !v)}
          className="self-start sm:self-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
        >
          {highTierOnly ? 'Showing Secrets / Eternals / Divines' : 'Showing All Tiers'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Controls Column */}
        <div className="glass-surface rounded-xl p-6 lg:col-span-7 space-y-6">
          {/* Pet Selector */}
          <div className="space-y-2">
            <label
              htmlFor="customizer-egg-select"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              1. Choose Base Egg / Pet
            </label>
            <select
              id="customizer-egg-select"
              value={activeEgg.id}
              onChange={(e) => onSelectEggId(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              {selectableEggs.map((egg) => (
                <option key={egg.id} value={egg.id}>
                  {egg.name} · {egg.rarity} · {formatMoneyPerSec(egg.incomePerSec)} ({egg.biome})
                </option>
              ))}
            </select>
          </div>

          {/* Mutation Selector */}
          <div className="space-y-2.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              2. Apply Mutation Multiplier
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MUTATIONS.map((mut) => {
                const selected = mut.id === mutationId;
                return (
                  <button
                    key={mut.id}
                    type="button"
                    onClick={() => setMutationId(mut.id)}
                    className="rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer"
                    style={{
                      borderColor: selected ? mut.accentHex : 'var(--border-hairline)',
                      backgroundColor: selected
                        ? 'rgba(255, 255, 255, 0.06)'
                        : 'rgba(2, 6, 23, 0.45)',
                    }}
                  >
                    <div
                      className="text-xs font-semibold truncate"
                      style={{ color: selected ? mut.accentHex : 'var(--text-primary)' }}
                    >
                      {mut.name}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[var(--text-muted)] mt-0.5">
                      {mut.multiplier}x · {mut.category}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Tier Selector */}
          <div className="space-y-2.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              3. Select Size Tier
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {SIZE_TIERS.map((size) => {
                const selected = size.id === sizeId;
                return (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => setSizeId(size.id)}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-white/5'
                        : 'border-[var(--border-hairline)] bg-slate-950/45 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {size.name}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[var(--text-muted)] mt-0.5">
                      {size.multiplier}x
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Trait Bonus */}
          <div className="space-y-2.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              4. Optional Aura / Enchant
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TRAIT_BONUSES.map((trait) => {
                const selected = trait.id === traitId;
                return (
                  <button
                    key={trait.id}
                    type="button"
                    onClick={() => setTraitId(trait.id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer truncate ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-white/5 text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] bg-slate-950/45 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {trait.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Output Column */}
        <div className="glass-elevated rounded-xl p-6 lg:col-span-5 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <EggVisual
                  egg={activeEgg}
                  mutationName={activeMutation.name}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold" style={{ color: rarityStyle.color }}>
                      {activeEgg.rarity}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-muted)] truncate">{activeEgg.biome}</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)] mt-1 truncate">
                    {activeMutation.name !== 'Normal' ? `${activeMutation.name} ` : ''}
                    {activeEgg.name}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                    {activeSize.name} ({activeSize.weightRange}) · {activeTrait.name}
                  </p>
                </div>
              </div>
              <Sparkles
                className="h-5 w-5 shrink-0"
                style={{ color: activeMutation.accentHex }}
              />
            </div>

            <div className="border-y border-[var(--border-hairline)] py-5 space-y-1">
              <span className="text-xs text-[var(--text-muted)] block">
                Calculated Modified Income
              </span>
              <div className="font-mono-tabular text-3xl sm:text-4xl font-semibold text-[var(--accent-primary)] tracking-tight">
                {formatMoneyPerSec(calculations.incomePerSec)}
              </div>
              <div className="font-mono-tabular text-xs text-[var(--text-muted)]">
                Base {formatMoneyPerSec(activeEgg.incomePerSec)} ×{' '}
                {calculations.totalMultiplier.toFixed(2)}x total multiplier
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-[var(--text-muted)] block">Income / Minute</span>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {formatMoneyPerSec(calculations.incomePerMin).replace('/s', '/min')}
                </span>
              </div>
              <div>
                <span className="text-xs text-[var(--text-muted)] block">Income / Hour</span>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {formatMoneyPerSec(calculations.incomePerHour).replace('/s', '/hr')}
                </span>
              </div>
              <div>
                <span className="text-xs text-[var(--text-muted)] block">Trade Index Value</span>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {formatCompactNumber(calculations.tradeIndex)} pts
                </span>
              </div>
              <div>
                <span className="text-xs text-[var(--text-muted)] block">Market Tier</span>
                <span className="font-medium text-[var(--accent-ice)]">
                  {calculations.tradeTier}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-contrast)',
            }}
          >
            <Plus className="h-4 w-4" />
            {addedFeedback ? 'Added to Profile Flex Team' : 'Add to My Flex Team'}
          </button>
        </div>
      </div>
    </section>
  );
}
