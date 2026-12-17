import { useMemo, useState } from 'react';
import { Calculator, Check, Package, Trash2 } from 'lucide-react';
import {
  formatMoneyPerSec,
  type MutationItem,
  type PetEggItem,
} from '../../worker/types';
import { getRarityColor } from '../lib/rarityColors';
import { MediaThumb } from './MediaThumb';

interface CalculatorAndCollectionPageProps {
  items: PetEggItem[];
  mutations: MutationItem[];
  ownedIds: string[];
  onToggleOwned: (id: string) => void;
  onClearCollection: () => void;
}

/**
 * Real Steal An Egg wiki income scaling formula (from Mutations wiki page):
 * - Up to 125x Base Weight: BaseIncome * (ActualWeight / BaseWeight)^(37/60) * MutationMult
 * - Above 125x Base Weight: BaseIncome * MutationMult * (ActualWeight / BaseWeight)^(2/5) * 125^(13/60)
 */
function calculateWikiIncome(
  baseIncome: number,
  baseWeight: number | null,
  actualWeight: number,
  mutationMult: number
): number {
  if (!baseWeight || baseWeight <= 0 || actualWeight <= 0) {
    return baseIncome * mutationMult;
  }
  const ratio = actualWeight / baseWeight;
  if (ratio <= 125) {
    return baseIncome * Math.pow(ratio, 37 / 60) * mutationMult;
  }
  return (
    baseIncome *
    mutationMult *
    Math.pow(ratio, 2 / 5) *
    Math.pow(125, 13 / 60)
  );
}

export function CalculatorAndCollectionPage({
  items,
  mutations,
  ownedIds,
  onToggleOwned,
  onClearCollection,
}: CalculatorAndCollectionPageProps) {
  const [petFilter, setPetFilter] = useState('');
  const [selectedPetId, setSelectedPetId] = useState<string>(
    () => items[0]?.id || ''
  );
  const [selectedMutationName, setSelectedMutationName] =
    useState<string>('Normal');
  const [weightInput, setWeightInput] = useState<string>('');
  const [confirmClear, setConfirmClear] = useState(false);

  const sortedItems = useMemo(() => {
    return [...items].sort(
      (a, b) => (b.incomePerSec ?? -1) - (a.incomePerSec ?? -1)
    );
  }, [items]);

  const filteredDropdownItems = useMemo(() => {
    const q = petFilter.trim().toLowerCase();
    if (!q) return sortedItems;
    return sortedItems.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.rarity.toLowerCase().includes(q) ||
        p.biome.toLowerCase().includes(q)
    );
  }, [sortedItems, petFilter]);

  const selectedPet = useMemo(() => {
    return (
      items.find((p) => p.id === selectedPetId) ||
      filteredDropdownItems[0] ||
      sortedItems[0] ||
      null
    );
  }, [items, selectedPetId, filteredDropdownItems, sortedItems]);

  const numericMutations = useMemo(() => {
    return mutations.filter(
      (m) => m.multiplier !== null && Number.isFinite(m.multiplier)
    );
  }, [mutations]);

  const activeMutation = useMemo(() => {
    if (selectedMutationName === 'Normal') {
      return { name: 'Normal', multiplier: 1 };
    }
    const found = numericMutations.find((m) => m.name === selectedMutationName);
    return {
      name: found?.name || 'Normal',
      multiplier: found?.multiplier ?? 1,
    };
  }, [numericMutations, selectedMutationName]);

  const effectiveWeight = useMemo(() => {
    const parsed = Number.parseFloat(weightInput);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
    return selectedPet?.baseWeight ?? 1;
  }, [weightInput, selectedPet]);

  const calculatedIncomePerSec = useMemo(() => {
    if (!selectedPet || selectedPet.incomePerSec === null) return null;
    return calculateWikiIncome(
      selectedPet.incomePerSec,
      selectedPet.baseWeight,
      effectiveWeight,
      activeMutation.multiplier
    );
  }, [selectedPet, effectiveWeight, activeMutation.multiplier]);

  const ownedItems = useMemo(() => {
    const set = new Set(ownedIds);
    return sortedItems.filter((item) => set.has(item.id));
  }, [sortedItems, ownedIds]);

  const collectionBaseIncome = useMemo(() => {
    return ownedItems.reduce(
      (sum, item) => sum + (item.incomePerSec ?? 0),
      0
    );
  }, [ownedItems]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Income Calculator & My Collection
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Calculate mutated pet income with the wiki&apos;s weight-scaling formula and save your owned collection on this device.
        </p>
      </div>

      {/* INCOME CALCULATOR */}
      <section className="surface-card rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
          <Calculator className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 className="font-display text-xl font-semibold">Income Calculator</h2>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Controls */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="calc-pet-filter"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Filter Pet List
                </label>
                <input
                  id="calc-pet-filter"
                  type="search"
                  value={petFilter}
                  onChange={(e) => setPetFilter(e.target.value)}
                  placeholder="Type pet name..."
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-slate-950/70 px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="calc-pet-select"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Select Pet ({filteredDropdownItems.length})
                </label>
                <select
                  id="calc-pet-select"
                  value={selectedPet?.id || ''}
                  onChange={(e) => {
                    setSelectedPetId(e.target.value);
                    setWeightInput('');
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-slate-950/70 px-3 text-sm text-[var(--text-primary)]"
                >
                  {filteredDropdownItems.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.rarity})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="calc-mutation-select"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Mutation Multiplier
                </label>
                <select
                  id="calc-mutation-select"
                  value={selectedMutationName}
                  onChange={(e) => setSelectedMutationName(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-slate-950/70 px-3 text-sm text-[var(--text-primary)]"
                >
                  <option value="Normal">Normal (1x)</option>
                  {numericMutations.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name} ({m.multiplierText || `${m.multiplier}x`})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="calc-weight-input"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Pet Weight (kg){' '}
                  {selectedPet?.baseWeight !== null && selectedPet?.baseWeight !== undefined
                    ? `· Base ${selectedPet.baseWeight} kg`
                    : '· Base weight: Unknown'}
                </label>
                <input
                  id="calc-weight-input"
                  type="number"
                  min="0.1"
                  step="any"
                  disabled={!selectedPet?.baseWeight}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder={
                    selectedPet?.baseWeight
                      ? String(selectedPet.baseWeight)
                      : 'Base weight unknown'
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-slate-950/70 px-3 font-mono-tabular text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] disabled:opacity-50"
                />
              </div>
            </div>

            {selectedPet?.baseWeight && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[var(--text-muted)]">
                  Quick Weight Presets:
                </span>
                {[1, 5, 25, 125, 200].map((mult) => {
                  const presetWeight = Number(
                    ((selectedPet.baseWeight || 1) * mult).toFixed(2)
                  );
                  return (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => setWeightInput(String(presetWeight))}
                      className="min-h-[38px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-mono-tabular text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                    >
                      {mult}x ({presetWeight} kg)
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Result Card */}
          <div className="lg:col-span-5 surface-elevated rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
            {selectedPet ? (
              <>
                <div className="flex items-center gap-3.5">
                  <MediaThumb
                    src={selectedPet.petImageUrl}
                    alt={selectedPet.name}
                    className="h-16 w-16 shrink-0"
                    placeholderLabel="No img"
                  />
                  <div className="min-w-0">
                    <div
                      className="text-xs font-semibold"
                      style={{ color: getRarityColor(selectedPet.rarity) }}
                    >
                      {selectedPet.rarity} · {selectedPet.biome || 'Unknown'}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[var(--text-primary)] truncate">
                      {selectedPet.name}
                    </h3>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {activeMutation.name} ({activeMutation.multiplier}x)
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-hairline)] pt-3 text-center">
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Per Sec</div>
                    <div className="font-mono-tabular text-sm sm:text-base font-bold text-[var(--accent-primary)] truncate">
                      {formatMoneyPerSec(calculatedIncomePerSec)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Per Min</div>
                    <div className="font-mono-tabular text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
                      {calculatedIncomePerSec !== null
                        ? formatMoneyPerSec(calculatedIncomePerSec * 60).replace('/s', '/m')
                        : 'Unknown'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Per Hour</div>
                    <div className="font-mono-tabular text-sm sm:text-base font-bold text-[var(--accent-amber)] truncate">
                      {calculatedIncomePerSec !== null
                        ? formatMoneyPerSec(calculatedIncomePerSec * 3600).replace('/s', '/h')
                        : 'Unknown'}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-sm text-[var(--text-muted)]">
                No pets loaded yet.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* MY COLLECTION (BROWSER LOCALSTORAGE) */}
      <section className="surface-card rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
              <Package className="h-5 w-5 text-[var(--accent-sky)]" />
              <h2 className="font-display text-xl font-semibold">
                My Collection ({ownedItems.length} / {items.length})
              </h2>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Saved only in your browser · Combined Base Income:{' '}
              <span className="font-mono-tabular font-semibold text-[var(--accent-primary)]">
                {formatMoneyPerSec(collectionBaseIncome)}
              </span>
            </p>
          </div>

          {ownedItems.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClearCollection();
                      setConfirmClear(false);
                    }}
                    className="min-h-[44px] rounded-xl bg-[var(--accent-rose)] px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-rose)] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear Collection
                </button>
              )}
            </div>
          )}
        </div>

        {ownedItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-hairline)] p-6 text-center text-sm text-[var(--text-muted)]">
            Your collection is empty. Tap &ldquo;Add to Collection&rdquo; on any card in the Pets &amp; Eggs tab to track your progress here.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ownedItems.map((item) => (
              <div
                key={item.id}
                className="surface-elevated rounded-xl p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MediaThumb
                    src={item.petImageUrl}
                    alt={item.name}
                    className="h-12 w-12 shrink-0"
                    placeholderLabel="No img"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {item.name}
                    </div>
                    <div className="flex items-center gap-2 text-xs font-mono-tabular">
                      <span style={{ color: getRarityColor(item.rarity) }}>
                        {item.rarity}
                      </span>
                      <span className="text-[var(--accent-primary)]">
                        {formatMoneyPerSec(item.incomePerSec)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleOwned(item.id)}
                  aria-label={`Remove ${item.name} from collection`}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] hover:bg-[var(--accent-rose)]/20 hover:text-[var(--accent-rose)] hover:border-[var(--accent-rose)]/40 cursor-pointer shrink-0"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
