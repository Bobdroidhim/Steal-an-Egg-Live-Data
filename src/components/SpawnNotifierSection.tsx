import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  MapPin,
  Radar,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  formatMoneyPerSec,
  MUTATIONS,
  RARITY_STYLES,
  type EggEntry,
  type Rarity,
  type SpawnEventEntry,
} from '../shared/eggData';
import { EggVisual } from './EggVisual';

interface SpawnNotifierSectionProps {
  eggs: EggEntry[];
  spawns: SpawnEventEntry[];
  onSpawnCreated: (nextSpawns: SpawnEventEntry[], created: SpawnEventEntry) => void;
}

const PAST_DAYS_PRESETS = [
  { label: 'Last 24 Hours', days: 1 },
  { label: 'Last 3 Days', days: 3 },
  { label: 'Last 7 Days', days: 7 },
  { label: 'Last 14 Days', days: 14 },
  { label: 'Last 30 Days', days: 30 },
];

const CHRISTMAS_U17_HIGHLIGHT_IDS = [
  'milestone-frosted-sovereign',
  'xmas-village-fractal-frost',
  'xmas-crate-tree-spirit',
  'xmas-village-pinecrest-turtle',
  'xmas-village-borealis-jellyfish',
  'xmas-crate-wicked-tinsel',
];

function formatTimeAgo(iso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - Date.parse(iso)) / 1000));
  if (diffSec < 60) return diffSec < 10 ? 'Just now' : `${diffSec}s ago`;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  return `${days}d ago`;
}

function playRareSpawnChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.08;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  } catch {
    // Ignore audio context restriction
  }
}

export function SpawnNotifierSection({
  eggs,
  spawns,
  onSpawnCreated,
}: SpawnNotifierSectionProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [soundAlerts, setSoundAlerts] = useState<boolean>(true);
  const [visualAlerts, setVisualAlerts] = useState<boolean>(true);
  const [latestAlertBanner, setLatestAlertBanner] =
    useState<SpawnEventEntry | null>(null);

  // Simulator / Manual Spawn Log State
  const [simEggId, setSimEggId] = useState<string>('xmas-village-fractal-frost');
  const [simMutation, setSimMutation] = useState<string>('Candycane');
  const [simLocation, setSimLocation] = useState<string>(
    'Christmas Village Fountain'
  );
  const [isSubmittingSpawn, setIsSubmittingSpawn] = useState(false);
  const [showWebhookSnippet, setShowWebhookSnippet] = useState(false);

  // Past Days Spawn History Radar State
  const [pastDays, setPastDays] = useState<number>(7);
  const [customDaysInput, setCustomDaysInput] = useState<string>('7');
  const [selectedRareRarities, setSelectedRareRarities] = useState<
    Record<'Divine' | 'Eternal' | 'Secret', boolean>
  >({
    Divine: true,
    Eternal: true,
    Secret: true,
  });

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(t);
  }, []);

  const eggById = useMemo(() => {
    const map = new Map<string, EggEntry>();
    for (const e of eggs) map.set(e.id, e);
    return map;
  }, [eggs]);

  const toggleRareRarity = (r: 'Divine' | 'Eternal' | 'Secret') => {
    setSelectedRareRarities((prev) => ({ ...prev, [r]: !prev[r] }));
  };

  const handleSimulateSpawn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingSpawn) return;
    setIsSubmittingSpawn(true);

    try {
      const res = await fetch('/api/spawns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eggId: simEggId,
          mutationName: simMutation,
          spawnLocation: simLocation,
          serverLabel: `Server #${Math.floor(100 + Math.random() * 899)}`,
          source: 'live',
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        entry?: SpawnEventEntry;
        spawns?: SpawnEventEntry[];
      };

      if (data.entry && Array.isArray(data.spawns)) {
        onSpawnCreated(data.spawns, data.entry);
        const isRare = ['Secret', 'Eternal', 'Divine'].includes(
          data.entry.rarity
        );
        if (isRare) {
          if (soundAlerts) playRareSpawnChime();
          if (visualAlerts) setLatestAlertBanner(data.entry);
        }
      }
    } finally {
      setIsSubmittingSpawn(false);
    }
  };

  // Filtered Past Rare Spawns
  const rareRadarSpawns = useMemo(() => {
    const safeDays = Math.max(1, Math.min(365, pastDays || 7));
    const cutoff = nowMs - safeDays * 86_400_000;

    return spawns.filter((sp) => {
      const ts = Date.parse(sp.timestamp);
      if (Number.isNaN(ts) || ts < cutoff) return false;
      if (sp.rarity === 'Divine') return selectedRareRarities.Divine;
      if (sp.rarity === 'Eternal') return selectedRareRarities.Eternal;
      if (sp.rarity === 'Secret') return selectedRareRarities.Secret;
      return false;
    });
  }, [spawns, pastDays, nowMs, selectedRareRarities]);

  const radarSummary = useMemo(() => {
    let divines = 0;
    let eternals = 0;
    let secrets = 0;
    const locationCounts: Record<string, number> = {};

    for (const sp of rareRadarSpawns) {
      if (sp.rarity === 'Divine') divines++;
      else if (sp.rarity === 'Eternal') eternals++;
      else if (sp.rarity === 'Secret') secrets++;
      locationCounts[sp.spawnLocation] =
        (locationCounts[sp.spawnLocation] || 0) + 1;
    }

    const sortedLocations = Object.entries(locationCounts).sort(
      (a, b) => b[1] - a[1]
    );

    return {
      total: rareRadarSpawns.length,
      divines,
      eternals,
      secrets,
      topLocations: sortedLocations.slice(0, 5),
    };
  }, [rareRadarSpawns]);

  const christmasHighlightsBreakdown = useMemo(() => {
    return CHRISTMAS_U17_HIGHLIGHT_IDS.map((id) => {
      const egg = eggById.get(id);
      const matching = rareRadarSpawns.filter((sp) => sp.eggId === id);
      const locations = Array.from(
        new Set(matching.map((m) => m.spawnLocation))
      );
      return {
        id,
        egg,
        count: matching.length,
        lastSeen: matching[0]?.timestamp || null,
        locations,
      };
    }).filter((item) => Boolean(item.egg));
  }, [eggById, rareRadarSpawns]);

  const webhookEndpoint =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/spawns`
      : 'https://your-portal/api/spawns';

  const luauSpawnSnippet = `local HttpService = game:GetService("HttpService")
HttpService:PostAsync("${webhookEndpoint}", HttpService:JSONEncode({
  eggName = "Fractal Frost",
  mutationName = "Candycane",
  spawnLocation = "Christmas Village Clocktower",
  serverLabel = "Server #" .. game.JobId:sub(1, 4),
  source = "webhook"
}), Enum.HttpContentType.ApplicationJson)`;

  return (
    <section
      id="spawns"
      className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-8"
    >
      {/* Header + Alert Toggles */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)]">
            Real-Time Webhook Stream & Historical Drop Radar
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1 text-balance">
            Live Spawn Notifier & Past Spawn Radar
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundAlerts((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              soundAlerts
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
            }`}
          >
            {soundAlerts ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            Rare Sound Alert: {soundAlerts ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={() => setVisualAlerts((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              visualAlerts
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            Banner Pop: {visualAlerts ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      {/* Live Visual Alert Banner for Secret/Eternal/Divine */}
      {visualAlerts && latestAlertBanner && (
        <div className="glass-elevated flex flex-wrap items-center justify-between gap-4 rounded-xl border-[var(--border-strong)] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <EggVisual
              egg={
                eggById.get(latestAlertBanner.eggId) || {
                  id: latestAlertBanner.eggId,
                  name: latestAlertBanner.eggName,
                  rarity: latestAlertBanner.rarity,
                  biome: latestAlertBanner.biome,
                }
              }
              mutationName={latestAlertBanner.mutationName}
              size="sm"
            />
            <div className="text-xs sm:text-sm">
              <span
                className="font-semibold"
                style={{
                  color: RARITY_STYLES[latestAlertBanner.rarity].color,
                }}
              >
                {latestAlertBanner.rarity} Spawn Alert:
              </span>{' '}
              <strong className="text-[var(--text-primary)]">
                {latestAlertBanner.mutationName !== 'Normal'
                  ? `${latestAlertBanner.mutationName} `
                  : ''}
                {latestAlertBanner.eggName}
              </strong>{' '}
              <span className="font-mono-tabular text-[var(--accent-primary)]">
                ({formatMoneyPerSec(latestAlertBanner.modifiedIncomePerSec)})
              </span>{' '}
              <span className="text-[var(--text-secondary)]">
                at {latestAlertBanner.spawnLocation}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLatestAlertBanner(null)}
            className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Part 1: Live Egg Spawn Feed + Simulator / Luau Webhook */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Simulate / Webhook Trigger Panel */}
        <div className="glass-surface rounded-xl p-5 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs text-[var(--text-muted)] block">
                POST /api/spawns
              </span>
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Push / Simulate Live Spawn
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowWebhookSnippet((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
            >
              <Terminal className="h-3.5 w-3.5" />
              {showWebhookSnippet ? 'Hide Luau' : 'Luau Script'}
            </button>
          </div>

          {showWebhookSnippet && (
            <pre className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-slate-950/80 p-3 text-[11px] font-mono-tabular text-[var(--text-secondary)]">
              {luauSpawnSnippet}
            </pre>
          )}

          <form onSubmit={handleSimulateSpawn} className="space-y-3">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                Egg / Pet
              </label>
              <select
                value={simEggId}
                onChange={(e) => setSimEggId(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {eggs.map((egg) => (
                  <option key={egg.id} value={egg.id}>
                    {egg.name} ({egg.rarity} · {formatMoneyPerSec(egg.incomePerSec)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  Mutation
                </label>
                <select
                  value={simMutation}
                  onChange={(e) => setSimMutation(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  {MUTATIONS.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name} ({m.multiplier}x)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  Spawn Point / Location
                </label>
                <input
                  type="text"
                  value={simLocation}
                  onChange={(e) => setSimLocation(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmittingSpawn}
              className="w-full rounded-lg px-4 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-contrast)',
              }}
            >
              {isSubmittingSpawn ? 'Broadcasting Spawn...' : 'Simulate / Log Spawn'}
            </button>
          </form>
        </div>

        {/* Live Spawn Stream List */}
        <div className="glass-surface rounded-xl p-5 lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs text-[var(--text-muted)] block">
                Most Recent Server & Webhook Spawns
              </span>
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Live Egg Spawn Feed
              </h3>
            </div>
            <span className="font-mono-tabular text-xs text-[var(--accent-primary)]">
              {spawns.length} Total Tracked
            </span>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] max-h-[340px] overflow-y-auto pr-1">
            {spawns.slice(0, 15).map((sp) => {
              const rStyle = RARITY_STYLES[sp.rarity];
              const eggRef = eggById.get(sp.eggId) || {
                id: sp.eggId,
                name: sp.eggName,
                rarity: sp.rarity,
                biome: sp.biome,
              };

              return (
                <div
                  key={sp.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <EggVisual
                      egg={eggRef}
                      mutationName={sp.mutationName}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span
                          className="font-semibold"
                          style={{ color: rStyle.color }}
                        >
                          {sp.rarity}
                        </span>
                        <span className="font-medium text-[var(--text-primary)] truncate">
                          {sp.mutationName !== 'Normal' ? `${sp.mutationName} ` : ''}
                          {sp.eggName}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                          ({sp.multiplier}x)
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                        {sp.biome} · {sp.spawnLocation} · {sp.serverLabel}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono-tabular">
                    <div className="text-xs font-semibold text-[var(--accent-primary)]">
                      {formatMoneyPerSec(sp.modifiedIncomePerSec)}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {formatTimeAgo(sp.timestamp, nowMs)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Part 2: Past Days Spawn History & Rare Drop Tracker */}
      <div className="glass-surface rounded-xl p-6 space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-[var(--border-hairline)] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-primary)]">
              <Radar className="h-4 w-4" />
              <span>Rare Spawn Radar & Points Breakdown</span>
            </div>
            <h3 className="font-display text-xl font-semibold text-[var(--text-primary)] mt-1">
              Past Days Rare Drop Tracker (Divines, Eternals & Secrets)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Past Days Filter Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              {PAST_DAYS_PRESETS.map((p) => {
                const active = pastDays === p.days;
                return (
                  <button
                    key={p.days}
                    type="button"
                    onClick={() => {
                      setPastDays(p.days);
                      setCustomDaysInput(String(p.days));
                    }}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)] font-semibold'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="custom-days-input"
                className="text-xs text-[var(--text-muted)] whitespace-nowrap"
              >
                Custom Days:
              </label>
              <input
                id="custom-days-input"
                type="number"
                min={1}
                max={365}
                value={customDaysInput}
                onChange={(e) => {
                  setCustomDaysInput(e.target.value);
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val >= 1) {
                    setPastDays(Math.min(365, Math.round(val)));
                  }
                }}
                className="w-16 rounded-md border border-[var(--border-hairline)] bg-slate-950/75 px-2 py-1.5 text-xs font-mono-tabular text-[var(--text-primary)]"
              />
            </div>
          </div>
        </div>

        {/* Rarity Checkboxes + Aggregate Counters */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            {(['Divine', 'Eternal', 'Secret'] as const).map((r) => {
              const style = RARITY_STYLES[r];
              return (
                <label
                  key={r}
                  className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer select-none"
                  style={{ color: style.color }}
                >
                  <input
                    type="checkbox"
                    checked={selectedRareRarities[r]}
                    onChange={() => toggleRareRarity(r)}
                    className="h-4 w-4 rounded accent-[var(--accent-primary)]"
                  />
                  <span>{r}</span>
                </label>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-5 font-mono-tabular text-xs">
            <span>
              Total Rare Spawns:{' '}
              <strong className="text-[var(--text-primary)]">
                {radarSummary.total}
              </strong>
            </span>
            <span style={{ color: RARITY_STYLES.Divine.color }}>
              Divine: {radarSummary.divines}
            </span>
            <span style={{ color: RARITY_STYLES.Eternal.color }}>
              Eternal: {radarSummary.eternals}
            </span>
            <span style={{ color: RARITY_STYLES.Secret.color }}>
              Secret: {radarSummary.secrets}
            </span>
          </div>
        </div>

        {/* Update 17 Divines, Eternals & Secrets Spotlight Breakdown */}
        <div className="space-y-3">
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Christmas Update 17 Rare Drop Breakdown ({pastDays}d Window)
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {christmasHighlightsBreakdown.map((item) => {
              if (!item.egg) return null;
              const rStyle = RARITY_STYLES[item.egg.rarity];
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-slate-950/55 p-4 flex items-center gap-3.5"
                >
                  <EggVisual egg={item.egg} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className="font-semibold"
                        style={{ color: rStyle.color }}
                      >
                        {item.egg.rarity}
                      </span>
                      <span className="font-mono-tabular text-[var(--accent-primary)]">
                        {formatMoneyPerSec(item.egg.incomePerSec)}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {item.egg.name}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] mt-0.5">
                      <span className="font-mono-tabular">
                        {item.count} spawns logged
                      </span>
                      <span className="truncate">
                        {item.locations[0] || item.egg.biome}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Spawn Points Breakdown */}
        {radarSummary.topLocations.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border-hairline)] pt-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] font-medium">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Active Spawn Points:
            </span>
            {radarSummary.topLocations.map(([loc, count]) => (
              <span
                key={loc}
                className="font-mono-tabular text-[var(--text-muted)]"
              >
                <strong className="text-[var(--text-primary)]">{loc}</strong> (
                {count})
              </span>
            ))}
          </div>
        )}

        {/* Filtered Historical Table */}
        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/75 text-[var(--text-muted)]">
              <tr>
                <th className="px-3.5 py-2.5 font-medium">Egg & Mutation</th>
                <th className="px-3.5 py-2.5 font-medium">Rarity</th>
                <th className="px-3.5 py-2.5 font-medium">Spawn Location</th>
                <th className="px-3.5 py-2.5 font-medium text-right">Modified $/s</th>
                <th className="px-3.5 py-2.5 font-medium text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {rareRadarSpawns.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-[var(--text-muted)]"
                  >
                    No Divine, Eternal, or Secret spawns match the selected day window and rarity checkboxes.
                  </td>
                </tr>
              ) : (
                rareRadarSpawns.map((sp) => (
                  <tr key={sp.id} className="hover:bg-white/5">
                    <td className="px-3.5 py-2.5 font-medium text-[var(--text-primary)]">
                      {sp.mutationName !== 'Normal' ? `${sp.mutationName} ` : ''}
                      {sp.eggName}
                    </td>
                    <td
                      className="px-3.5 py-2.5 font-semibold"
                      style={{ color: RARITY_STYLES[sp.rarity].color }}
                    >
                      {sp.rarity}
                    </td>
                    <td className="px-3.5 py-2.5 text-[var(--text-secondary)]">
                      {sp.spawnLocation} ·{' '}
                      <span className="text-[var(--text-muted)]">{sp.biome}</span>
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono-tabular font-semibold text-[var(--accent-primary)]">
                      {formatMoneyPerSec(sp.modifiedIncomePerSec)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono-tabular text-[var(--text-muted)] whitespace-nowrap">
                      {new Date(sp.timestamp).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
