import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminUpdateModal } from './components/AdminUpdateModal';
import { EggDictionarySection } from './components/EggDictionarySection';
import { EggIndexSection } from './components/EggIndexSection';
import { EggVisual } from './components/EggVisual';
import { LiveTimersBar, type RobloxTelemetry } from './components/LiveTimersBar';
import {
  MutationCustomizer,
  type CustomBuildEntry,
} from './components/MutationCustomizer';
import { ParticleField } from './components/ParticleField';
import {
  RobloxProfileSection,
  type RobloxProfileData,
} from './components/RobloxProfileSection';
import { SpawnNotifierSection } from './components/SpawnNotifierSection';
import {
  DEFAULT_GAME_CONFIG,
  formatMoneyPerSec,
  INITIAL_SPAWNS,
  THEME_REGISTRY,
  type GameConfigState,
  type HatchLogEntry,
  type RobloxMediaInfo,
  type SpawnEventEntry,
  type ThemeId,
} from './shared/eggData';

type ActiveTab =
  | 'overview'
  | 'dictionary'
  | 'spawns'
  | 'customizer'
  | 'profile';

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [config, setConfig] = useState<GameConfigState>(DEFAULT_GAME_CONFIG);
  const [previewThemeId, setPreviewThemeId] = useState<ThemeId | null>(null);
  const [particlesEnabled, setParticlesEnabled] = useState<boolean>(() =>
    readStorageJson('eggpulse_particles', true)
  );
  const [telemetry, setTelemetry] = useState<RobloxTelemetry | null>(null);
  const [robloxMedia, setRobloxMedia] = useState<RobloxMediaInfo | null>(null);
  const [isRefreshingTelemetry, setIsRefreshingTelemetry] = useState(false);

  const [recentHatches, setRecentHatches] = useState<HatchLogEntry[]>([]);
  const [hatchTotals, setHatchTotals] = useState<Record<string, number>>({});
  const [spawns, setSpawns] = useState<SpawnEventEntry[]>(INITIAL_SPAWNS);

  const [ownedEggIds, setOwnedEggIds] = useState<string[]>(() =>
    readStorageJson<string[]>('eggpulse_owned_eggs', [
      'xmas-crate-gingerman',
      'xmas-village-jinglebug',
    ])
  );
  const [cursedBells, setCursedBells] = useState<number>(() =>
    readStorageJson<number>('eggpulse_cursed_bells', 124500)
  );
  const [customTeam, setCustomTeam] = useState<CustomBuildEntry[]>(() =>
    readStorageJson<CustomBuildEntry[]>('eggpulse_custom_team', [])
  );
  const [profile, setProfile] = useState<RobloxProfileData | null>(() =>
    readStorageJson<RobloxProfileData | null>('eggpulse_roblox_profile', null)
  );

  const [customizerEggId, setCustomizerEggId] = useState<string>(
    'milestone-frosted-sovereign'
  );
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);
  const [iconImgFailed, setIconImgFailed] = useState(false);

  const activeThemeId: ThemeId = previewThemeId || config.activeThemeId;
  const activeTheme =
    THEME_REGISTRY[activeThemeId] || THEME_REGISTRY['christmas-world'];

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeThemeId);
  }, [activeThemeId]);

  useEffect(() => {
    try {
      localStorage.setItem('eggpulse_owned_eggs', JSON.stringify(ownedEggIds));
    } catch {
      // Ignore storage error
    }
  }, [ownedEggIds]);

  useEffect(() => {
    try {
      localStorage.setItem('eggpulse_cursed_bells', JSON.stringify(cursedBells));
    } catch {
      // Ignore storage error
    }
  }, [cursedBells]);

  useEffect(() => {
    try {
      localStorage.setItem('eggpulse_custom_team', JSON.stringify(customTeam));
    } catch {
      // Ignore storage error
    }
  }, [customTeam]);

  useEffect(() => {
    try {
      localStorage.setItem('eggpulse_particles', JSON.stringify(particlesEnabled));
    } catch {
      // Ignore storage error
    }
  }, [particlesEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('eggpulse_roblox_profile', JSON.stringify(profile));
    } catch {
      // Ignore storage error
    }
  }, [profile]);

  const loadGameData = useCallback(async () => {
    try {
      const res = await fetch('/api/game-data');
      if (!res.ok) return;
      const data = (await res.json()) as {
        config?: GameConfigState;
        recentHatches?: HatchLogEntry[];
        hatchTotals?: Record<string, number>;
        telemetry?: RobloxTelemetry;
        media?: RobloxMediaInfo | null;
      };
      if (data.config) setConfig(data.config);
      if (Array.isArray(data.recentHatches)) setRecentHatches(data.recentHatches);
      if (data.hatchTotals) setHatchTotals(data.hatchTotals);
      if (data.telemetry) setTelemetry(data.telemetry);
      if (data.media) {
        setRobloxMedia(data.media);
        setBannerImgFailed(false);
        setIconImgFailed(false);
      }
    } catch {
      // Retain local default config
    }
  }, []);

  const loadRobloxMedia = useCallback(async () => {
    try {
      const res = await fetch('/api/roblox-media');
      if (!res.ok) return;
      const data = (await res.json()) as RobloxMediaInfo;
      setRobloxMedia(data);
      setBannerImgFailed(false);
      setIconImgFailed(false);
    } catch {
      // Non-fatal media fallback
    }
  }, []);

  const loadSpawns = useCallback(async () => {
    try {
      const res = await fetch('/api/spawns');
      if (!res.ok) return;
      const data = (await res.json()) as { spawns?: SpawnEventEntry[] };
      if (Array.isArray(data.spawns) && data.spawns.length > 0) {
        setSpawns(data.spawns);
      }
    } catch {
      // Keep initial spawns
    }
  }, []);

  const refreshTelemetry = useCallback(async () => {
    setIsRefreshingTelemetry(true);
    try {
      const res = await fetch('/api/game-data?force=1');
      if (!res.ok) return;
      const data = (await res.json()) as {
        config?: GameConfigState;
        telemetry?: RobloxTelemetry;
        media?: RobloxMediaInfo | null;
      };
      if (data.config) setConfig(data.config);
      if (data.telemetry) setTelemetry(data.telemetry);
      if (data.media) {
        setRobloxMedia(data.media);
        setBannerImgFailed(false);
        setIconImgFailed(false);
      }
    } catch {
      // Non-fatal telemetry polling error
    } finally {
      setIsRefreshingTelemetry(false);
    }
  }, []);

  useEffect(() => {
    void loadGameData();
    void loadRobloxMedia();
    void loadSpawns();
    const interval = window.setInterval(() => {
      void loadGameData();
      void loadSpawns();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [loadGameData, loadRobloxMedia, loadSpawns]);

  const handleToggleOwned = useCallback((eggId: string) => {
    setOwnedEggIds((prev) =>
      prev.includes(eggId)
        ? prev.filter((id) => id !== eggId)
        : [...prev, eggId]
    );
  }, []);

  const handleLogHatch = useCallback(
    async (payload: {
      eggId: string;
      actionType: 'Hatched' | 'Stolen';
      mutationName: string;
      playerName: string;
    }) => {
      try {
        const res = await fetch('/api/hatches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          recentHatches?: HatchLogEntry[];
          hatchTotals?: Record<string, number>;
        };
        if (Array.isArray(data.recentHatches)) setRecentHatches(data.recentHatches);
        if (data.hatchTotals) setHatchTotals(data.hatchTotals);
      } catch {
        // Ignore transient network errors
      }
    },
    []
  );

  const handleSelectForCustomizer = useCallback((eggId: string) => {
    setCustomizerEggId(eggId);
    setActiveTab('customizer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAddCustomPet = useCallback((entry: CustomBuildEntry) => {
    setCustomTeam((prev) => [entry, ...prev].slice(0, 12));
  }, []);

  const handleRemoveCustomPet = useCallback((uid: string) => {
    setCustomTeam((prev) => prev.filter((p) => p.uid !== uid));
  }, []);

  const featuredSovereign = useMemo(
    () =>
      config.eggs.find((e) => e.id === config.featuredMilestoneEggId) ||
      config.eggs.find((e) => e.rarity === 'Divine') ||
      config.eggs[0],
    [config.eggs, config.featuredMilestoneEggId]
  );

  const updateDetected = Boolean(
    config.updateDetected || telemetry?.updateDetected
  );

  const officialHeroBanner =
    !bannerImgFailed && robloxMedia?.bannerUrls?.[0]
      ? robloxMedia.bannerUrls[0]
      : null;

  const officialGameIcon =
    !iconImgFailed && robloxMedia?.iconUrl ? robloxMedia.iconUrl : null;

  const navTabs: Array<{ id: ActiveTab; label: string }> = [
    { id: 'overview', label: 'Live Tracker' },
    { id: 'dictionary', label: 'Egg Dictionary' },
    { id: 'spawns', label: 'Spawn Notifier' },
    { id: 'customizer', label: 'Customizer' },
    { id: 'profile', label: 'Player Profile' },
  ];

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <ParticleField mode={activeTheme.particleMode} enabled={particlesEnabled} />

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            EggPulse
          </button>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer underline-offset-8 ${
                    active
                      ? 'text-[var(--text-primary)] underline decoration-[var(--accent-primary)] decoration-2'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsAdminOpen(true)}
              className="rounded-lg px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-contrast)',
              }}
            >
              Admin Update
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher Row */}
        <div className="flex md:hidden items-center gap-2 overflow-x-auto border-t border-[var(--border-hairline)] px-4 py-2">
          {navTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)] font-semibold'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main id="top" className="relative z-20 space-y-12 pb-16 pt-6 sm:pt-8">
        {/* Hero Banner (shown on Overview, compact switcher always accessible) */}
        {activeTab === 'overview' && (
          <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-4">
            {updateDetected && (
              <div className="glass-elevated flex flex-wrap items-center justify-between gap-3 rounded-xl px-5 py-3 border-[var(--border-strong)]">
                <div className="text-xs sm:text-sm text-[var(--text-primary)]">
                  <strong className="text-[var(--accent-primary)]">
                    New Roblox Update Auto-Synced
                  </strong>
                  <span className="text-[var(--text-secondary)]">
                    {' '}
                    · Steal an Egg published a newer game timestamp
                    {config.detectedRobloxUpdatedAt
                      ? ` (${new Date(config.detectedRobloxUpdatedAt).toLocaleString()})`
                      : ''}
                    .
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('spawns')}
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer whitespace-nowrap"
                >
                  View Spawn Radar
                </button>
              </div>
            )}

            <div
              className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-solid)]"
              style={{ backgroundImage: activeTheme.backdropGradient }}
            >
              {/* Official Roblox Game Thumbnail Banner when available */}
              {officialHeroBanner && (
                <img
                  src={officialHeroBanner}
                  alt="Steal an Egg Official Roblox Game Banner"
                  referrerPolicy="no-referrer"
                  onError={() => setBannerImgFailed(true)}
                  className="absolute inset-0 h-full w-full object-cover opacity-35"
                />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[var(--bg-canvas)] via-[var(--bg-canvas)]/88 to-[var(--bg-canvas)]/60"
              />

              <div className="relative grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      {officialGameIcon && (
                        <img
                          src={officialGameIcon}
                          alt="Steal an Egg Official Roblox Icon"
                          referrerPolicy="no-referrer"
                          onError={() => setIconImgFailed(true)}
                          className="h-10 w-10 rounded-lg border border-[var(--border-strong)] object-cover shrink-0"
                        />
                      )}
                      <div className="text-xs font-medium text-[var(--accent-primary)]">
                        {telemetry?.name || 'Steal an Egg'} ·{' '}
                        {previewThemeId
                          ? `Previewing ${activeTheme.name}`
                          : `${config.updateVersion} — ${config.updateTitle}`}
                      </div>
                    </div>

                    <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.1] text-balance">
                      {activeTheme.headline}
                    </h1>
                    <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
                      {activeTheme.subheadline}
                    </p>
                  </div>

                  {/* Theme Switcher Toolbar */}
                  <div className="space-y-2.5 pt-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                      <span>Dynamic Theme Engine</span>
                      <button
                        type="button"
                        onClick={() => setParticlesEnabled((v) => !v)}
                        className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Atmosphere Particles: {particlesEnabled ? 'On' : 'Off'}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(Object.keys(THEME_REGISTRY) as ThemeId[]).map((tId) => {
                        const t = THEME_REGISTRY[tId];
                        const isActive = activeThemeId === tId;
                        return (
                          <button
                            key={tId}
                            type="button"
                            onClick={() =>
                              setPreviewThemeId(
                                tId === config.activeThemeId ? null : tId
                              )
                            }
                            className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              isActive
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)] font-semibold'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {t.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Featured Milestone Showcase Card using Procedural 3D SVG EggVisual */}
                <div className="lg:col-span-5 flex flex-col justify-between glass-elevated rounded-xl p-5 gap-4">
                  <div className="flex items-center gap-4">
                    <EggVisual
                      egg={featuredSovereign}
                      mutationName="Frosted Cursed"
                      size="lg"
                    />

                    <div className="min-w-0 space-y-1">
                      <div className="text-xs font-semibold text-[#FDE047]">
                        Featured Milestone · Divine
                      </div>
                      <h2 className="font-display text-xl font-semibold text-[var(--text-primary)] truncate">
                        {featuredSovereign?.name || 'Frosted Sovereign'}
                      </h2>
                      <div className="font-mono-tabular text-lg font-semibold text-[var(--accent-primary)]">
                        {formatMoneyPerSec(
                          featuredSovereign?.incomePerSec || 27_000_000_000
                        )}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        Unlock:{' '}
                        {config.featuredMilestoneGoal.toLocaleString('en-US')}{' '}
                        Cursed Bells
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--border-hairline)] pt-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab('dictionary')}
                      className="rounded-lg border border-[var(--border-hairline)] bg-slate-950/60 px-3 py-2 text-center text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Egg Dictionary ({config.eggs.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('spawns')}
                      className="rounded-lg border border-[var(--border-strong)] bg-[var(--accent-primary)]/15 px-3 py-2 text-center text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/25 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Live Spawn Radar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'overview' && (
          <>
            <LiveTimersBar
              config={config}
              telemetry={telemetry}
              isRefreshingTelemetry={isRefreshingTelemetry}
              onRefreshTelemetry={() => void refreshTelemetry()}
              recentHatches={recentHatches}
              hatchTotals={hatchTotals}
              cursedBells={cursedBells}
              onCursedBellsChange={setCursedBells}
              onLogHatch={handleLogHatch}
              activePlayerName={
                profile?.displayName || profile?.name || 'Collector'
              }
            />

            <EggIndexSection
              eggs={config.eggs}
              ownedEggIds={ownedEggIds}
              hatchTotals={hatchTotals}
              onToggleOwned={handleToggleOwned}
              onSelectForCustomizer={handleSelectForCustomizer}
            />

            {/* Patch Notes & KV Sync Archive */}
            <section
              id="patches"
              className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-6"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-medium text-[var(--accent-primary)]">
                    Zero-Touch Roblox Auto-Sync Changelog
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1">
                    Recent Game Patch Notes
                  </h2>
                </div>
                <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                  Last KV Sync:{' '}
                  {new Date(config.lastSyncedAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {config.patchNotes.map((patch) => (
                  <article
                    key={patch.id}
                    className="glass-surface rounded-xl p-6 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                      <span className="font-semibold text-[var(--accent-primary)]">
                        {patch.version}
                      </span>
                      <span className="font-mono-tabular">
                        {new Date(patch.publishedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                      {patch.title}
                    </h3>
                    <ul className="space-y-1.5 text-sm text-[var(--text-secondary)] list-disc pl-5">
                      {patch.highlights.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'dictionary' && (
          <EggDictionarySection
            eggs={config.eggs}
            ownedEggIds={ownedEggIds}
            onToggleOwned={handleToggleOwned}
            onSelectForCustomizer={handleSelectForCustomizer}
          />
        )}

        {activeTab === 'spawns' && (
          <SpawnNotifierSection
            eggs={config.eggs}
            spawns={spawns}
            onSpawnCreated={(nextSpawns) => setSpawns(nextSpawns)}
          />
        )}

        {activeTab === 'customizer' && (
          <MutationCustomizer
            eggs={config.eggs}
            selectedEggId={customizerEggId}
            onSelectEggId={setCustomizerEggId}
            onAddCustomPet={handleAddCustomPet}
          />
        )}

        {activeTab === 'profile' && (
          <RobloxProfileSection
            eggs={config.eggs}
            theme={activeTheme}
            profile={profile}
            onProfileLoaded={setProfile}
            ownedEggIds={ownedEggIds}
            onToggleOwned={handleToggleOwned}
            customTeam={customTeam}
            onRemoveCustomPet={handleRemoveCustomPet}
            cursedBells={cursedBells}
            onSyncFromServerProfile={(synced) => {
              setOwnedEggIds(synced.ownedEggIds);
              setCursedBells(synced.cursedBells);
            }}
          />
        )}
      </main>

      <footer className="relative z-20 border-t border-[var(--border-hairline)] py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-4 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>EggPulse · Steal an Egg Live Tracker & Index</span>
          <div className="flex flex-wrap items-center gap-5">
            {navTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[var(--text-primary)] cursor-pointer"
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </footer>

      <AdminUpdateModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        config={config}
        onConfigUpdated={(next) => {
          setConfig(next);
          setPreviewThemeId(null);
          void loadRobloxMedia();
        }}
      />
    </div>
  );
}
