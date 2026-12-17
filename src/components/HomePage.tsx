import {
  Clock,
  Database,
  ExternalLink,
  Gamepad2,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { formatCompactCount, type SiteDataSnapshot } from '../../worker/types';
import { MediaThumb } from './MediaThumb';

interface HomePageProps {
  data: SiteDataSnapshot | null;
  isLoading: boolean;
  secondsUntilRefresh: number;
  onManualRefresh: () => void;
  onNavigate: (page: 'pets' | 'world' | 'calculator' | 'live') => void;
  onOpenLiveSection: (
    section: 'all' | 'events' | 'admin-abuse' | 'spawns' | 'codes' | 'youtube'
  ) => void;
}

export function HomePage({
  data,
  isLoading,
  secondsUntilRefresh,
  onManualRefresh,
  onNavigate,
  onOpenLiveSection,
}: HomePageProps) {
  const roblox = data?.roblox;
  const sync = data?.sync;
  const heroArt = roblox?.artUrls?.[0] || null;

  const formattedUpdated = roblox?.updatedAt
    ? new Date(roblox.updatedAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Unknown';

  const lastSyncedLabel = sync?.lastSuccessfulSyncAt
    ? new Date(sync.lastSuccessfulSyncAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Not synced yet';

  return (
    <div className="space-y-6">
      {/* Official Game Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {heroArt && (
          <img
            src={heroArt}
            alt={`${roblox?.name || 'Steal An Egg'} official Roblox art`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[var(--bg-canvas)] via-[var(--bg-canvas)]/82 to-[var(--bg-canvas)]/45"
        />

        <div className="relative flex flex-col gap-6 p-5 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <MediaThumb
              src={roblox?.iconUrl || null}
              alt={`${roblox?.name || 'Steal An Egg'} official icon`}
              className="h-20 w-20 sm:h-24 sm:w-24 shrink-0"
              placeholderLabel="Game Icon"
            />

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[var(--accent-primary)]">
                {roblox?.creatorName
                  ? `By ${roblox.creatorName} · Roblox Universe ${roblox.universeId}`
                  : `Roblox Universe ${roblox?.universeId || 'Unknown'}`}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight text-balance">
                {roblox?.name || 'Steal An Egg'}
              </h1>
              <p className="max-w-2xl text-sm text-[var(--text-secondary)] line-clamp-3">
                {roblox?.description ||
                  'Live Roblox telemetry and CC-BY-SA community catalog powered by Cloudflare Workers and Cloudflare KV.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('pets')}
              className="min-h-[44px] rounded-xl px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-contrast)',
              }}
            >
              Browse Pets & Eggs
            </button>
            {roblox?.rootPlaceId && (
              <a
                href={`https://www.roblox.com/games/${roblox.rootPlaceId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-slate-950/65 px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] whitespace-nowrap"
              >
                Play on Roblox
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Live Telemetry Cards (2x2 on phones, 4-col on desktop) */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Playing Now</span>
            <Users className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[var(--accent-primary)]">
            {isLoading && !data
              ? '...'
              : roblox?.playing !== null && roblox?.playing !== undefined
                ? roblox.playing.toLocaleString('en-US')
                : 'Unknown'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Live Roblox active players
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Visits</span>
            <Gamepad2 className="h-4 w-4 text-[var(--accent-sky)]" />
          </div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {isLoading && !data
              ? '...'
              : formatCompactCount(roblox?.visits ?? null)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {roblox?.favoritedCount !== null && roblox?.favoritedCount !== undefined
              ? `${formatCompactCount(roblox.favoritedCount)} favorites`
              : 'Favorites: Unknown'}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Last Game Update</span>
            <Clock className="h-4 w-4 text-[var(--accent-amber)]" />
          </div>
          <div className="font-mono-tabular text-base sm:text-lg font-semibold text-[var(--text-primary)] leading-snug">
            {isLoading && !data ? '...' : formattedUpdated}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Reported by Roblox API
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Catalog Synced</span>
            <Database className="h-4 w-4 text-[var(--accent-rose)]" />
          </div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {isLoading && !data
              ? '...'
              : data?.petsAndEggs.length.toLocaleString('en-US') || '0'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {data ? `${data.biomes.length} biomes · ${data.mutations.length} mutations` : 'Loading catalog'}
          </div>
        </div>
      </section>

      {/* Live Sections Quick Access */}
      <section className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Live Events, Logs, Codes &amp; YouTube
          </h2>
          <button
            type="button"
            onClick={() => onOpenLiveSection('all')}
            className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            Open All Live Sections
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          <button
            type="button"
            onClick={() => onOpenLiveSection('events')}
            className="min-h-[52px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-left hover:border-[var(--border-strong)] cursor-pointer"
          >
            <div className="text-xs font-semibold text-[var(--accent-primary)]">
              Events &amp; Timers
            </div>
            <div className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              {data?.liveEvents.length || 0} tracked
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenLiveSection('admin-abuse')}
            className="min-h-[52px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-left hover:border-[var(--border-strong)] cursor-pointer"
          >
            <div className="text-xs font-semibold text-[var(--accent-rose)]">
              Admin Abuse Log
            </div>
            <div className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              {data?.adminAbuseLog.length || 0} entries
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenLiveSection('spawns')}
            className="min-h-[52px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-left hover:border-[var(--border-strong)] cursor-pointer"
          >
            <div className="text-xs font-semibold text-[var(--accent-sky)]">
              Spawn Log
            </div>
            <div className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              {data?.spawnLog.automaticAvailable
                ? `${data.spawnLog.reports.length} reports`
                : 'No public API'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenLiveSection('codes')}
            className="min-h-[52px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-left hover:border-[var(--border-strong)] cursor-pointer"
          >
            <div className="text-xs font-semibold text-[var(--accent-amber)]">
              Codes Tracker
            </div>
            <div className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              {data?.codes.length || 0} found
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenLiveSection('youtube')}
            className="col-span-2 sm:col-span-1 min-h-[52px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-left hover:border-[var(--border-strong)] cursor-pointer"
          >
            <div className="text-xs font-semibold text-[var(--accent-rose)]">
              YouTube Videos
            </div>
            <div className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              {data?.youtube.status === 'live'
                ? `${data.youtube.videos.length} latest`
                : data?.youtube.status === 'unconfigured'
                  ? 'Key needed'
                  : 'Checking'}
            </div>
          </button>
        </div>
      </section>

      {/* Official Roblox Art Gallery */}
      {roblox && roblox.artUrls.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
            Official Game Gallery
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {roblox.artUrls.map((url, idx) => (
              <div
                key={url}
                className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-slate-950 aspect-video"
              >
                <img
                  src={url}
                  alt={`Steal An Egg official screenshot ${idx + 1}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sync Status & Source Transparency */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="surface-card rounded-2xl p-5 lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <ShieldCheck className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>Automatic Sync Status</span>
            </div>
            <button
              type="button"
              onClick={onManualRefresh}
              disabled={isLoading}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh ({secondsUntilRefresh}s)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[var(--text-muted)] block">Sync Health</span>
              <span className="font-semibold text-[var(--accent-primary)]">
                {sync?.status === 'live'
                  ? 'Live (Roblox + Wiki)'
                  : sync?.status === 'partial'
                    ? 'Partial (Keeping last good data)'
                    : 'Fallback (Keeping last good data)'}
              </span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Last Updated</span>
              <span className="font-mono-tabular text-[var(--text-primary)]">
                {lastSyncedLabel}
              </span>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            Cloudflare Cron checks Roblox and wiki sources every 5 minutes and stores the latest good snapshot in Cloudflare KV. This page automatically refreshes every 60 seconds.
          </p>

          {sync?.errorMessage && (
            <p className="text-xs text-[var(--accent-amber)]">
              Note from last check: {sync.errorMessage} — showing last good saved data.
            </p>
          )}
        </div>

        <div className="surface-card rounded-2xl p-5 lg:col-span-6 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Verified Public Data Sources
          </h2>
          <div className="space-y-2.5 text-xs">
            {(sync?.sources || []).map((src) => (
              <div
                key={src.name}
                className="rounded-xl border border-[var(--border-hairline)] bg-slate-950/50 p-3 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {src.name}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--accent-primary)]">
                    {src.license}
                  </span>
                </div>
                <p className="text-[var(--text-muted)]">{src.notes}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Note: Hatch chances are synced from the wiki&apos;s Drop Rates page when listed; pets without published odds show &ldquo;Unknown&rdquo;.
          </p>
        </div>
      </section>
    </div>
  );
}
