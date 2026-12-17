import { useEffect, useMemo, useState } from 'react';
import { Bell, Clock, Flame, RefreshCw, Snowflake, Sparkles, Terminal } from 'lucide-react';
import {
  formatCompactNumber,
  formatMoneyPerSec,
  RARITY_STYLES,
  type EggEntry,
  type GameConfigState,
  type HatchLogEntry,
} from '../shared/eggData';

export interface RobloxTelemetry {
  universeId: string | null;
  name: string;
  playing: number | null;
  visits: number | null;
  favoritedCount: number | null;
  updated: string | null;
  fetchedAt: string;
  source: 'roblox-live' | 'cached' | 'unavailable';
  updateDetected: boolean;
  detectedRobloxUpdatedAt: string | null;
  note?: string;
}

interface LiveTimersBarProps {
  config: GameConfigState;
  telemetry: RobloxTelemetry | null;
  isRefreshingTelemetry: boolean;
  onRefreshTelemetry: () => void;
  recentHatches: HatchLogEntry[];
  hatchTotals: Record<string, number>;
  cursedBells: number;
  onCursedBellsChange: (next: number) => void;
  onLogHatch: (payload: {
    eggId: string;
    actionType: 'Hatched' | 'Stolen';
    mutationName: string;
    playerName: string;
  }) => Promise<void>;
  activePlayerName: string;
}

function formatCountdownParts(targetMs: number, nowMs: number) {
  const diff = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return {
    days,
    hours,
    minutes,
    seconds,
    expired: diff === 0,
  };
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export function LiveTimersBar({
  config,
  telemetry,
  isRefreshingTelemetry,
  onRefreshTelemetry,
  recentHatches,
  hatchTotals,
  cursedBells,
  onCursedBellsChange,
  onLogHatch,
  activePlayerName,
}: LiveTimersBarProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [cycleOffsetMinutes, setCycleOffsetMinutes] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('eggpulse_cycle_offset_min');
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [selectedEggId, setSelectedEggId] = useState<string>(
    config.eggs[0]?.id || 'xmas-crate-wicked-tinsel'
  );
  const [actionType, setActionType] = useState<'Hatched' | 'Stolen'>('Hatched');
  const [mutationName, setMutationName] = useState<string>('Normal');
  const [isLogging, setIsLogging] = useState(false);
  const [showLuaDrawer, setShowLuaDrawer] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!config.eggs.some((e) => e.id === selectedEggId) && config.eggs[0]) {
      setSelectedEggId(config.eggs[0].id);
    }
  }, [config.eggs, selectedEggId]);

  const updateOffset = (next: number) => {
    const normalized = ((next % 20) + 20) % 20;
    setCycleOffsetMinutes(normalized);
    try {
      localStorage.setItem('eggpulse_cycle_offset_min', String(normalized));
    } catch {
      // Ignore storage error
    }
  };

  // Christmas Mines Elevator: triggers every 30 minutes at :00 and :30
  const elevatorTimer = useMemo(() => {
    const nowDate = new Date(nowMs);
    const min = nowDate.getUTCMinutes();
    const sec = nowDate.getUTCSeconds();
    const secIntoHalfHour = (min % 30) * 60 + sec;
    const isWindowOpen = secIntoHalfHour < 180; // 3-min departure window
    const remainingSeconds = 1800 - secIntoHalfHour;
    const mm = Math.floor(remainingSeconds / 60);
    const ss = remainingSeconds % 60;
    return {
      isWindowOpen,
      countdownText: `${pad2(mm)}:${pad2(ss)}`,
      windowLeftText: `${pad2(Math.floor((180 - secIntoHalfHour) / 60))}:${pad2((180 - secIntoHalfHour) % 60)}`,
    };
  }, [nowMs]);

  // Day / Night & Admin Abuse 20-min Server Cycle (10m Day, 6m Night, 4m Admin Abuse Window)
  const serverCycle = useMemo(() => {
    const totalSeconds = Math.floor(nowMs / 1000) + cycleOffsetMinutes * 60;
    const cyclePos = ((totalSeconds % 1200) + 1200) % 1200; // 20-minute cycle
    let phase: 'Daylight' | 'Nightfall' | 'Admin Abuse Window';
    let phaseRemaining: number;

    if (cyclePos < 600) {
      phase = 'Daylight';
      phaseRemaining = 600 - cyclePos;
    } else if (cyclePos < 960) {
      phase = 'Nightfall';
      phaseRemaining = 960 - cyclePos;
    } else {
      phase = 'Admin Abuse Window';
      phaseRemaining = 1200 - cyclePos;
    }

    const mm = Math.floor(phaseRemaining / 60);
    const ss = phaseRemaining % 60;
    return {
      phase,
      remainingText: `${pad2(mm)}:${pad2(ss)}`,
    };
  }, [nowMs, cycleOffsetMinutes]);

  const majorCountdown = useMemo(() => {
    const target = Date.parse(config.countdownTargetIso);
    if (Number.isNaN(target)) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    }
    return formatCountdownParts(target, nowMs);
  }, [config.countdownTargetIso, nowMs]);

  const milestoneGoal = config.featuredMilestoneGoal || 500_000;
  const milestonePct = Math.min(100, (cursedBells / milestoneGoal) * 100);
  const remainingBells = Math.max(0, milestoneGoal - cursedBells);
  const cratesPossible = Math.floor(cursedBells / 1500);

  const totalLoggedCount = useMemo(
    () => Object.values(hatchTotals).reduce((sum, n) => sum + n, 0),
    [hatchTotals]
  );

  const handleSubmitHatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEggId || isLogging) return;
    setIsLogging(true);
    try {
      await onLogHatch({
        eggId: selectedEggId,
        actionType,
        mutationName,
        playerName: activePlayerName || 'Collector',
      });
    } finally {
      setIsLogging(false);
    }
  };

  const quickFeaturedEggs: EggEntry[] = useMemo(
    () =>
      config.eggs
        .filter((e) => e.isFeatured)
        .slice(0, 4),
    [config.eggs]
  );

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/hatches/webhook`
      : 'https://your-portal/api/hatches/webhook';

  const luaSnippet = `local HttpService = game:GetService("HttpService")
local payload = HttpService:JSONEncode({
  eggId = "xmas-crate-wicked-tinsel",
  actionType = "Hatched",
  mutationName = "Candycane",
  playerName = game.Players.LocalPlayer.Name
})
HttpService:PostAsync("${webhookUrl}", payload, Enum.HttpContentType.ApplicationJson)`;

  return (
    <section id="timers" className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Live Roblox Telemetry Strip */}
      <div className="glass-surface rounded-xl px-5 py-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div>
              <span className="text-xs font-medium text-[var(--text-muted)] block">
                Roblox Game Telemetry
              </span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {telemetry?.name || 'Steal an Egg'}
              </span>
            </div>

            <div className="h-7 w-px bg-[var(--border-hairline)] hidden sm:block" />

            <div>
              <span className="text-xs text-[var(--text-muted)] block">Active Players</span>
              <span className="font-mono-tabular text-base font-semibold text-[var(--accent-primary)]">
                {telemetry?.playing !== null && telemetry?.playing !== undefined
                  ? telemetry.playing.toLocaleString('en-US')
                  : 'Sync Ready'}
              </span>
            </div>

            <div>
              <span className="text-xs text-[var(--text-muted)] block">Favorites</span>
              <span className="font-mono-tabular text-base font-semibold text-[var(--text-primary)]">
                {telemetry?.favoritedCount !== null && telemetry?.favoritedCount !== undefined
                  ? formatCompactNumber(telemetry.favoritedCount)
                  : '—'}
              </span>
            </div>

            <div>
              <span className="text-xs text-[var(--text-muted)] block">Total Visits</span>
              <span className="font-mono-tabular text-base font-semibold text-[var(--text-primary)]">
                {telemetry?.visits !== null && telemetry?.visits !== undefined
                  ? formatCompactNumber(telemetry.visits)
                  : '—'}
              </span>
            </div>

            <div>
              <span className="text-xs text-[var(--text-muted)] block">Last Roblox Update</span>
              <span className="font-mono-tabular text-xs font-medium text-[var(--text-secondary)]">
                {telemetry?.updated
                  ? new Date(telemetry.updated).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : telemetry?.note || 'Awaiting Universe ID'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-[var(--text-muted)] font-mono-tabular whitespace-nowrap">
              {telemetry?.source === 'roblox-live'
                ? 'Live Roblox API'
                : telemetry?.source === 'cached'
                  ? 'Cached Snapshot'
                  : '30s Auto-Poll'}
            </span>
            <button
              type="button"
              onClick={onRefreshTelemetry}
              disabled={isRefreshingTelemetry}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingTelemetry ? 'animate-spin' : ''}`} />
              Refresh Stats
            </button>
          </div>
        </div>
      </div>

      {/* 3-Column Event Timers Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Christmas Mines Elevator */}
        <div className="glass-surface rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Triggers at :00 and :30 every hour
              </p>
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] mt-1">
                Christmas Mines Elevator
              </h3>
            </div>
            <Snowflake className="h-5 w-5 text-[var(--accent-ice)] shrink-0" />
          </div>

          <div className="flex items-baseline justify-between gap-2 pt-1">
            <span className="font-mono-tabular text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              {elevatorTimer.isWindowOpen
                ? elevatorTimer.windowLeftText
                : elevatorTimer.countdownText}
            </span>
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                elevatorTimer.isWindowOpen
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {elevatorTimer.isWindowOpen ? 'Elevator Open Now' : 'Until Next Descent'}
            </span>
          </div>
        </div>

        {/* Day / Night & Admin Abuse Cycle */}
        <div className="glass-surface rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                20-Minute Server Cycle · Offset {cycleOffsetMinutes}m
              </p>
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] mt-1">
                Day / Night & Admin Cycle
              </h3>
            </div>
            <Flame className="h-5 w-5 text-[var(--accent-secondary)] shrink-0" />
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-mono-tabular text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                {serverCycle.remainingText}
              </span>
              <span className="ml-2.5 text-xs font-medium text-[var(--accent-primary)]">
                {serverCycle.phase}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => updateOffset(cycleOffsetMinutes - 1)}
                className="rounded-md border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-mono-tabular text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                aria-label="Shift cycle minus 1 minute"
              >
                -1m
              </button>
              <button
                type="button"
                onClick={() => updateOffset(cycleOffsetMinutes + 1)}
                className="rounded-md border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-mono-tabular text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                aria-label="Shift cycle plus 1 minute"
              >
                +1m
              </button>
            </div>
          </div>
        </div>

        {/* Major Update Countdown */}
        <div className="glass-surface rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Next Scheduled Release
              </p>
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] mt-1">
                {config.countdownTitle}
              </h3>
            </div>
            <Clock className="h-5 w-5 text-[var(--accent-primary)] shrink-0" />
          </div>

          <div className="flex items-baseline justify-between gap-2">
            {majorCountdown.expired ? (
              <span className="font-display text-2xl font-semibold text-[var(--accent-primary)]">
                Update Window Live
              </span>
            ) : (
              <div className="font-mono-tabular text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                {majorCountdown.days}d {pad2(majorCountdown.hours)}h{' '}
                {pad2(majorCountdown.minutes)}m {pad2(majorCountdown.seconds)}s
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cursed Bells Milestone + Live Hatch & Steal Tracker */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cursed Bells Progress */}
        <div className="glass-surface rounded-xl p-6 lg:col-span-5 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Milestone Divine · $27B/s Income
              </span>
              <h3 className="font-display text-xl font-semibold text-[var(--text-primary)] mt-1">
                Frosted Sovereign Progress
              </h3>
            </div>
            <Bell className="h-5 w-5 text-[#FDE047] shrink-0" />
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="font-mono-tabular text-2xl font-semibold text-[var(--text-primary)]">
                {cursedBells.toLocaleString('en-US')}
              </span>
              <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                Goal: {milestoneGoal.toLocaleString('en-US')} Cursed Bells
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/80 border border-[var(--border-hairline)]">
              <div
                className="h-full rounded-full transition-transform duration-300"
                style={{
                  width: `${milestonePct}%`,
                  background:
                    'linear-gradient(90deg, var(--accent-primary), var(--accent-ice))',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <span className="font-mono-tabular">
                {milestonePct.toFixed(1)}% complete · {remainingBells.toLocaleString('en-US')} left
              </span>
              <span className="font-mono-tabular">
                {cratesPossible} Christmas Crates equivalent
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[1500, 15000, 50000].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => onCursedBellsChange(cursedBells + delta)}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-mono-tabular font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
              >
                +{delta.toLocaleString('en-US')} Bells
              </button>
            ))}
            <input
              type="number"
              min={0}
              max={10000000}
              value={cursedBells}
              onChange={(e) =>
                onCursedBellsChange(Math.max(0, Number(e.target.value) || 0))
              }
              aria-label="Current Cursed Bells count"
              className="w-32 rounded-lg border border-[var(--border-hairline)] bg-slate-950/60 px-3 py-2 text-xs font-mono-tabular text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>

        {/* Live Egg & Hatch Logger */}
        <div className="glass-surface rounded-xl p-6 lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Real-Time Community & Personal Feed · {totalLoggedCount.toLocaleString('en-US')}{' '}
                Logged
              </span>
              <h3 className="font-display text-xl font-semibold text-[var(--text-primary)] mt-1">
                Live Egg & Hatch Tracker
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowLuaDrawer((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
            >
              <Terminal className="h-3.5 w-3.5" />
              {showLuaDrawer ? 'Hide Lua Webhook' : 'Lua Webhook'}
            </button>
          </div>

          {showLuaDrawer && (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 p-4 space-y-2">
              <p className="text-xs text-[var(--text-secondary)]">
                Send hatched or stolen drops automatically from Roblox or test tools via{' '}
                <code className="font-mono-tabular text-[var(--accent-primary)]">
                  POST /api/hatches/webhook
                </code>
                .
              </p>
              <pre className="overflow-x-auto text-[11px] leading-relaxed font-mono-tabular text-[var(--text-secondary)]">
                {luaSnippet}
              </pre>
            </div>
          )}

          <form onSubmit={handleSubmitHatch} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <select
              value={selectedEggId}
              onChange={(e) => setSelectedEggId(e.target.value)}
              aria-label="Select egg or pet"
              className="sm:col-span-5 rounded-lg border border-[var(--border-hairline)] bg-slate-950/70 px-3 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              {config.eggs.map((egg) => (
                <option key={egg.id} value={egg.id}>
                  {egg.name} ({egg.rarity} · {egg.biome})
                </option>
              ))}
            </select>

            <select
              value={actionType}
              onChange={(e) =>
                setActionType(e.target.value === 'Stolen' ? 'Stolen' : 'Hatched')
              }
              aria-label="Select acquisition method"
              className="sm:col-span-2 rounded-lg border border-[var(--border-hairline)] bg-slate-950/70 px-3 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="Hatched">Hatched</option>
              <option value="Stolen">Stolen</option>
            </select>

            <select
              value={mutationName}
              onChange={(e) => setMutationName(e.target.value)}
              aria-label="Select mutation"
              className="sm:col-span-3 rounded-lg border border-[var(--border-hairline)] bg-slate-950/70 px-3 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="Normal">Normal (1x)</option>
              <option value="Golden">Golden (1.5x)</option>
              <option value="Diamond">Diamond (2x)</option>
              <option value="Rainbow">Rainbow (2.5x)</option>
              <option value="Candycane">Candycane (3x)</option>
              <option value="Vine">Vine (4x)</option>
              <option value="Frosted Cursed">Frosted Cursed (5x)</option>
            </select>

            <button
              type="submit"
              disabled={isLogging}
              className="sm:col-span-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-contrast)',
              }}
            >
              {isLogging ? 'Saving...' : 'Log Drop'}
            </button>
          </form>

          {/* Quick Log Shortcuts */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>Quick log:</span>
            {quickFeaturedEggs.map((egg) => (
              <button
                key={egg.id}
                type="button"
                onClick={() =>
                  void onLogHatch({
                    eggId: egg.id,
                    actionType: 'Hatched',
                    mutationName: 'Normal',
                    playerName: activePlayerName || 'Collector',
                  })
                }
                className="rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
              >
                + {egg.name}
              </button>
            ))}
          </div>

          {/* Recent Live Feed */}
          <div className="border-t border-[var(--border-hairline)] pt-3">
            {recentHatches.length === 0 ? (
              <div className="flex items-center justify-between py-2 text-xs text-[var(--text-muted)]">
                <span>No drops logged yet this session. Log a hatch or steal above to track rates.</span>
                <Sparkles className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
              </div>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {recentHatches.slice(0, 6).map((h) => {
                  const rarityStyle = RARITY_STYLES[h.rarity];
                  return (
                    <div
                      key={h.id}
                      className="flex items-center justify-between gap-3 text-xs py-1 border-b border-[var(--border-hairline)] last:border-b-0"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="font-semibold shrink-0"
                          style={{ color: rarityStyle.color }}
                        >
                          {h.rarity}
                        </span>
                        <span className="text-[var(--text-primary)] font-medium truncate">
                          {h.mutationName !== 'Normal' ? `${h.mutationName} ` : ''}
                          {h.eggName}
                        </span>
                        <span className="text-[var(--text-muted)] hidden sm:inline truncate">
                          · {h.actionType} by {h.playerName}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 font-mono-tabular">
                        <span className="text-[var(--accent-primary)]">
                          {formatMoneyPerSec(h.incomePerSec)}
                        </span>
                        <span className="text-[var(--text-muted)]">
                          {new Date(h.timestamp).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
