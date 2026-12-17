import { useCallback, useEffect, useState } from 'react';
import { Calculator, Globe, Home, RefreshCw, Sparkles, Zap } from 'lucide-react';
import type { SiteDataSnapshot } from '../worker/types';
import { CalculatorAndCollectionPage } from './components/CalculatorAndCollectionPage';
import { HomePage } from './components/HomePage';
import {
  LiveEventsHubPage,
  type LiveSectionFilter,
} from './components/LiveEventsHubPage';
import { PetsAndEggsPage } from './components/PetsAndEggsPage';
import { WorldAndNotesPage } from './components/WorldAndNotesPage';

type PageId = 'home' | 'live' | 'pets' | 'world' | 'calculator';

const COLLECTION_STORAGE_KEY = 'eggpulse_my_collection_v1';
const REFRESH_INTERVAL_SEC = 60;

function loadSavedCollection(): string[] {
  try {
    const raw = localStorage.getItem(COLLECTION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('home');
  const [liveFilter, setLiveFilter] = useState<LiveSectionFilter>('all');
  const [data, setData] = useState<SiteDataSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [secondsUntilRefresh, setSecondsUntilRefresh] = useState<number>(
    REFRESH_INTERVAL_SEC
  );
  const [ownedIds, setOwnedIds] = useState<string[]>(loadSavedCollection);

  useEffect(() => {
    try {
      localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(ownedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [ownedIds]);

  const fetchSiteData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/site-data', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Sync endpoint returned HTTP ${res.status}`);
      }
      const next = (await res.json()) as SiteDataSnapshot;
      setData(next);
      setFetchError(null);
      setSecondsUntilRefresh(REFRESH_INTERVAL_SEC);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach sync endpoint';
      setFetchError(message);
      setSecondsUntilRefresh(REFRESH_INTERVAL_SEC);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSiteData();
  }, [fetchSiteData]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsUntilRefresh((prev) => {
        if (prev <= 1) {
          void fetchSiteData();
          return REFRESH_INTERVAL_SEC;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [fetchSiteData]);

  const handleToggleOwned = useCallback((id: string) => {
    setOwnedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleClearCollection = useCallback(() => {
    setOwnedIds([]);
  }, []);

  const handleNavigate = useCallback((page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenLiveSection = useCallback((section: LiveSectionFilter) => {
    setLiveFilter(section);
    setActivePage('live');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navItems: Array<{
    id: PageId;
    label: string;
    mobileLabel: string;
    icon: typeof Home;
  }> = [
    { id: 'home', label: 'Home', mobileLabel: 'Home', icon: Home },
    {
      id: 'live',
      label: 'Live & Events',
      mobileLabel: 'Live',
      icon: Zap,
    },
    {
      id: 'pets',
      label: 'Pets & Eggs',
      mobileLabel: 'Pets',
      icon: Sparkles,
    },
    {
      id: 'world',
      label: 'Biomes & Notes',
      mobileLabel: 'Biomes',
      icon: Globe,
    },
    {
      id: 'calculator',
      label: 'Calc & Bag',
      mobileLabel: 'Calc',
      icon: Calculator,
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* Compact Sticky Top Bar (Strict 3-zone) */}
      <header className="sticky top-0 z-40 h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] cursor-pointer whitespace-nowrap shrink-0"
          >
            EggPulse
          </button>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`min-h-[40px] px-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer underline-offset-8 ${
                    active
                      ? 'text-[var(--text-primary)] underline decoration-[var(--accent-primary)] decoration-2 font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => void fetchSiteData()}
            disabled={isLoading}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-mono-tabular font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[var(--accent-primary)] ${
                isLoading ? 'animate-spin' : ''
              }`}
            />
            <span>{secondsUntilRefresh}s</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-5 pb-24 sm:px-6 sm:pt-7 md:pb-12 lg:px-8 space-y-5">
        {fetchError && (
          <div className="rounded-xl border border-[var(--accent-amber)]/40 bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--accent-amber)]">
            Live refresh check failed ({fetchError}). Showing the last good saved snapshot
            {data?.sync.lastSuccessfulSyncAt
              ? ` from ${new Date(data.sync.lastSuccessfulSyncAt).toLocaleString('en-US')}`
              : ''}
            .
          </div>
        )}

        {activePage === 'home' && (
          <HomePage
            data={data}
            isLoading={isLoading}
            secondsUntilRefresh={secondsUntilRefresh}
            onManualRefresh={() => void fetchSiteData()}
            onNavigate={(page) => handleNavigate(page)}
            onOpenLiveSection={handleOpenLiveSection}
          />
        )}

        {activePage === 'live' && (
          <LiveEventsHubPage
            liveEvents={data?.liveEvents || []}
            adminAbuseLog={data?.adminAbuseLog || []}
            spawnLog={data?.spawnLog || null}
            codes={data?.codes || []}
            youtube={data?.youtube || null}
            initialFilter={liveFilter}
          />
        )}

        {activePage === 'pets' && (
          <PetsAndEggsPage
            items={data?.petsAndEggs || []}
            ownedIds={ownedIds}
            onToggleOwned={handleToggleOwned}
          />
        )}

        {activePage === 'world' && (
          <WorldAndNotesPage
            biomes={data?.biomes || []}
            mutations={data?.mutations || []}
            events={data?.events || []}
            updateNotes={data?.updateNotes || []}
          />
        )}

        {activePage === 'calculator' && (
          <CalculatorAndCollectionPage
            items={data?.petsAndEggs || []}
            mutations={data?.mutations || []}
            ownedIds={ownedIds}
            onToggleOwned={handleToggleOwned}
            onClearCollection={handleClearCollection}
          />
        )}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-[var(--border-hairline)] py-6 text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 lg:px-8">
          <span>
            EggPulse · Roblox Public APIs, Steal An Egg Fandom Wiki (CC-BY-SA) &amp; YouTube Data API v3
          </span>
          <span>
            Hosted on Cloudflare Workers &amp; KV · Read-only auto-synced 24/7
          </span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md md:hidden pb-safe"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`min-h-[54px] flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                active
                  ? 'text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate max-w-full">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
