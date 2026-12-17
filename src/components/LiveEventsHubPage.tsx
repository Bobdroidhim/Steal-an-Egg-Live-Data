import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Flame,
  KeyRound,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Youtube,
  Zap,
} from 'lucide-react';
import type {
  AdminAbuseLogEntry,
  CodeEntry,
  EventScheduleSpec,
  LiveEventEntry,
  SpawnLogSection,
  YouTubeFeedSection,
} from '../../worker/types';
import { MediaThumb } from './MediaThumb';

interface LiveEventsHubPageProps {
  liveEvents: LiveEventEntry[];
  adminAbuseLog: AdminAbuseLogEntry[];
  spawnLog: SpawnLogSection | null;
  codes: CodeEntry[];
  youtube: YouTubeFeedSection | null;
  initialFilter?: LiveSectionFilter;
}

export type LiveSectionFilter =
  | 'all'
  | 'events'
  | 'admin-abuse'
  | 'spawns'
  | 'codes'
  | 'youtube';

function formatDurationMs(ms: number): string {
  if (ms <= 0) return '00s';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  if (hours > 0) return `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  return `${pad(minutes)}m ${pad(seconds)}s`;
}

function formatLocalDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Unknown';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCountdownInfo(
  schedule: EventScheduleSpec,
  nowMs: number
): {
  badgeText: string;
  countdownText: string;
  localDetailText: string;
  isLive: boolean;
} {
  if (schedule.kind === 'window') {
    const startMs = Date.parse(schedule.startUtc);
    const endMs = Date.parse(schedule.endUtc);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs)) {
      if (nowMs < startMs) {
        return {
          badgeText: 'Upcoming',
          countdownText: `Starts in ${formatDurationMs(startMs - nowMs)}`,
          localDetailText: `Local start: ${formatLocalDateTime(schedule.startUtc)}`,
          isLive: false,
        };
      }
      if (nowMs <= endMs) {
        return {
          badgeText: 'Live Now',
          countdownText: `Ends in ${formatDurationMs(endMs - nowMs)}`,
          localDetailText: `Ends local time: ${formatLocalDateTime(schedule.endUtc)}`,
          isLive: true,
        };
      }
      return {
        badgeText: 'Past Event',
        countdownText: 'Ended',
        localDetailText: `Ran ${formatLocalDateTime(schedule.startUtc)} – ${formatLocalDateTime(schedule.endUtc)}`,
        isLive: false,
      };
    }
  }

  if (schedule.kind === 'recurring') {
    const intervalMs = schedule.intervalMinutes * 60 * 1000;
    const offsetMs = schedule.offsetMinutes * 60 * 1000;
    const current = new Date(nowMs);
    // Align relative to current UTC hour
    const hourStart = Date.UTC(
      current.getUTCFullYear(),
      current.getUTCMonth(),
      current.getUTCDate(),
      current.getUTCHours(),
      0,
      0,
      0
    );
    let nextTrigger = hourStart + offsetMs;
    while (nextTrigger <= nowMs) {
      nextTrigger += intervalMs;
    }
    const nextLocal = new Date(nextTrigger).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
    return {
      badgeText: 'Repeating Cycle',
      countdownText: `Next in ${formatDurationMs(nextTrigger - nowMs)}`,
      localDetailText: `Next local trigger: ${nextLocal} · ${schedule.scheduleText}`,
      isLive: false,
    };
  }

  return {
    badgeText: 'No Fixed Clock',
    countdownText: 'Not published by game API',
    localDetailText:
      schedule.kind === 'unscheduled'
        ? schedule.reason
        : 'Schedule dates could not be parsed.',
    isLive: false,
  };
}

export function LiveEventsHubPage({
  liveEvents,
  adminAbuseLog,
  spawnLog,
  codes,
  youtube,
  initialFilter = 'all',
}: LiveEventsHubPageProps) {
  const [filter, setFilter] = useState<LiveSectionFilter>(initialFilter);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showPastEvents, setShowPastEvents] = useState(false);

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const localTimezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
    } catch {
      return 'Local Time';
    }
  }, []);

  const visibleEvents = useMemo(() => {
    return liveEvents.filter((ev) => {
      if (showPastEvents || ev.category === 'core') return true;
      if (ev.schedule.kind === 'window') {
        const endMs = Date.parse(ev.schedule.endUtc);
        if (!Number.isNaN(endMs) && endMs < nowMs) return false;
      }
      return true;
    });
  }, [liveEvents, showPastEvents, nowMs]);

  const pastEventsCount = liveEvents.length - visibleEvents.length;

  const filterTabs: Array<{ id: LiveSectionFilter; label: string }> = [
    { id: 'all', label: 'All Live Sections' },
    { id: 'events', label: `Events (${liveEvents.length})` },
    { id: 'admin-abuse', label: `Admin Abuse (${adminAbuseLog.length})` },
    { id: 'spawns', label: 'Spawn Log' },
    { id: 'codes', label: `Codes (${codes.length})` },
    { id: 'youtube', label: `YouTube (${youtube?.videos.length || 0})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Live Events, Logs, Codes &amp; YouTube
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            All countdowns and dates automatically adjust to your local timezone ({localTimezone}).
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {filterTabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. EVENTS & LOCAL COUNTDOWNS */}
      {(filter === 'all' || filter === 'events') && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-[var(--accent-primary)]" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                Events &amp; Local Countdowns
              </h2>
            </div>

            {pastEventsCount > 0 && (
              <button
                type="button"
                onClick={() => setShowPastEvents((v) => !v)}
                className="min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
              >
                {showPastEvents
                  ? 'Hide Past Roblox Events'
                  : `Show Past Roblox Events (${pastEventsCount})`}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {visibleEvents.map((ev) => {
              const timer = getCountdownInfo(ev.schedule, nowMs);
              return (
                <article
                  key={ev.id}
                  className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start gap-3.5">
                      <MediaThumb
                        src={ev.imageUrl}
                        alt={ev.name}
                        className="h-20 w-24 shrink-0"
                        aspectClass="aspect-[4/3]"
                        placeholderLabel="No event art"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`font-semibold ${
                              timer.isLive
                                ? 'text-[var(--accent-primary)]'
                                : ev.schedule.kind === 'unscheduled'
                                  ? 'text-[var(--accent-amber)]'
                                  : 'text-[var(--accent-sky)]'
                            }`}
                          >
                            {timer.badgeText}
                          </span>
                          <span aria-hidden="true" className="text-[var(--text-muted)]">
                            ·
                          </span>
                          <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                            {timer.countdownText}
                          </span>
                        </div>

                        <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                          {ev.name}
                        </h3>

                        <p className="text-xs text-[var(--text-muted)]">
                          {timer.localDetailText}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                      {ev.whatHappens}
                    </p>

                    {/* Eggs that can appear */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        Eggs / Pets That Can Appear ({ev.eggs.length})
                      </div>
                      {ev.eggs.length === 0 ? (
                        <div className="text-xs text-[var(--text-muted)]">
                          No specific eggs listed for this event in the public wiki/Roblox feeds yet.
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {ev.eggs.map((egg) => (
                            <a
                              key={`${ev.id}-${egg.name}`}
                              href={egg.wikiUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-slate-950/60 px-2.5 py-1.5 shrink-0 hover:border-[var(--border-strong)]"
                            >
                              <MediaThumb
                                src={egg.imageUrl}
                                alt={egg.eggName}
                                className="h-8 w-8 shrink-0"
                                placeholderLabel="?"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
                                  {egg.name}
                                </div>
                                <div className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                                  {egg.rarity}
                                </div>
                              </div>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-muted)]">
                    <a
                      href={ev.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--accent-sky)] hover:underline"
                    >
                      Source: {ev.sourceName}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <span className="font-mono-tabular">
                      Updated {formatLocalDateTime(ev.lastUpdatedAt)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. ADMIN ABUSE LOG */}
      {(filter === 'all' || filter === 'admin-abuse') && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-[var(--accent-rose)]" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                Admin Abuse &amp; Major Update Log
              </h2>
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              Official Roblox Virtual Events &amp; Wiki Admin Abuse Records
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Shows official developer-posted Admin Abuse / update events from Roblox plus wiki-documented Admin Abuse pets &amp; mutations. Note: unannounced live in-server admin commands are not published on any public Roblox API.
          </p>

          <div className="space-y-3">
            {adminAbuseLog.slice(0, 12).map((entry) => (
              <article
                key={entry.id}
                className="surface-card rounded-2xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <MediaThumb
                      src={entry.imageUrl}
                      alt={entry.title}
                      className="h-16 w-20 shrink-0"
                      aspectClass="aspect-[4/3]"
                      placeholderLabel="No img"
                    />
                    <div className="space-y-1">
                      <div className="font-mono-tabular text-xs font-semibold text-[var(--accent-amber)]">
                        {formatLocalDateTime(entry.date)}
                      </div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                        {entry.title}
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                        {entry.whatHappens}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-3 text-xs sm:grid-cols-2">
                  <div>
                    <span className="font-semibold text-[var(--text-primary)] block">
                      New Zones / Events
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {entry.newZones.length > 0
                        ? entry.newZones.join(', ')
                        : 'None listed in source'}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--text-primary)] block">
                      Boosts &amp; Mutations
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {entry.boosts.length > 0
                        ? entry.boosts.join(', ')
                        : 'None listed in source'}
                    </span>
                  </div>
                </div>

                {entry.spawnedEggs.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      Spawned Eggs / Pets Listed
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {entry.spawnedEggs.map((egg) => (
                        <a
                          key={`${entry.id}-${egg.name}`}
                          href={egg.wikiUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-slate-950/60 px-2.5 py-1.5 shrink-0"
                        >
                          <MediaThumb
                            src={egg.imageUrl}
                            alt={egg.name}
                            className="h-7 w-7 shrink-0"
                            placeholderLabel="?"
                          />
                          <span className="text-xs text-[var(--text-primary)] whitespace-nowrap">
                            {egg.name}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-xs text-[var(--text-muted)]">
                  <a
                    href={entry.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent-sky)] hover:underline"
                  >
                    Source: {entry.sourceName}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 3. SPAWN LOG */}
      {(filter === 'all' || filter === 'spawns') && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radar className="h-5 w-5 text-[var(--accent-sky)]" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                Live Spawn Log
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
              Last checked: {formatLocalDateTime(spawnLog?.lastCheckedAt)}
            </span>
          </div>

          {spawnLog && spawnLog.reports.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {spawnLog.reports.map((rep) => (
                <article
                  key={rep.id}
                  className="surface-card rounded-2xl p-4 flex items-center gap-3.5"
                >
                  <MediaThumb
                    src={rep.imageUrl}
                    alt={rep.eggName}
                    className="h-14 w-14 shrink-0"
                    placeholderLabel="No img"
                  />
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-display text-base font-bold text-[var(--text-primary)] truncate">
                      {rep.eggName}
                    </h3>
                    <div className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                      {formatLocalDateTime(rep.reportedAt)}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] truncate">
                      Source: {rep.sourceName}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-5 space-y-2">
              <div className="text-sm font-semibold text-[var(--accent-amber)]">
                Automatic Live Spawn Feed Unavailable
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                {spawnLog?.statusNote ||
                  'No public Roblox API or reusable wiki feed provides live in-server egg spawns. No fake spawn entries are generated.'}
              </p>
              <div className="text-xs text-[var(--text-muted)]">
                Sources checked: {spawnLog?.sourceName || 'Roblox APIs & Fandom Wiki'} · Last checked{' '}
                <span className="font-mono-tabular">
                  {formatLocalDateTime(spawnLog?.lastCheckedAt)}
                </span>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 4. CODES */}
      {(filter === 'all' || filter === 'codes') && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[var(--accent-amber)]" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                Game Codes
              </h2>
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              YouTube titles &amp; community edits are strictly labeled Unconfirmed
            </span>
          </div>

          {codes.length === 0 ? (
            <div className="surface-card rounded-2xl p-5 space-y-2">
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                No Confirmed Active Codes Published
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Neither the official Roblox Game Description nor the Roblox Group Shout currently lists an active code. When one appears in official sources, the wiki, or YouTube videos, it will appear here marked Confirmed or Unconfirmed with its exact source and date.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {codes.map((c) => {
                const confirmed = c.status === 'Confirmed';
                return (
                  <article
                    key={c.id}
                    className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                            confirmed
                              ? 'text-[var(--accent-primary)]'
                              : 'text-[var(--accent-amber)]'
                          }`}
                        >
                          {confirmed ? (
                            <ShieldCheck className="h-4 w-4" />
                          ) : (
                            <ShieldAlert className="h-4 w-4" />
                          )}
                          {c.status}
                        </span>
                        <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                          {formatLocalDateTime(c.date)}
                        </span>
                      </div>

                      <div className="font-mono-tabular text-lg font-bold text-[var(--text-primary)] break-all">
                        {c.code}
                      </div>

                      {c.reward && (
                        <p className="text-xs text-[var(--text-secondary)]">
                          {c.reward}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-xs text-[var(--text-muted)]">
                      {c.sourceUrl ? (
                        <a
                          href={c.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--accent-sky)] hover:underline"
                        >
                          {c.sourceName}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span>{c.sourceName}</span>
                      )}
                      <span className="font-mono-tabular">
                        Checked {formatLocalDateTime(c.lastCheckedAt)}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 5. YOUTUBE DATA API FEED */}
      {(filter === 'all' || filter === 'youtube') && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Youtube className="h-5 w-5 text-[var(--accent-rose)]" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                Newest Steal an Egg YouTube Videos
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-mono-tabular">
              <Clock className="h-3.5 w-3.5" />
              <span>
                Checks every {youtube?.checkIntervalMinutes || 30}m · Last checked:{' '}
                {formatLocalDateTime(youtube?.lastCheckedAt)}
              </span>
            </div>
          </div>

          {youtube?.errorMessage && (
            <div className="surface-card rounded-2xl p-4 text-xs sm:text-sm text-[var(--accent-amber)]">
              {youtube.errorMessage}
            </div>
          )}

          {youtube && youtube.videos.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {youtube.videos.map((v) => (
                <a
                  key={v.id}
                  href={v.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-card rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[var(--border-strong)] transition-colors"
                >
                  <div>
                    {v.thumbnailUrl ? (
                      <div className="aspect-video w-full bg-slate-950 overflow-hidden">
                        <img
                          src={v.thumbnailUrl}
                          alt={v.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <MediaThumb
                        src={null}
                        alt={v.title}
                        aspectClass="aspect-video"
                        className="w-full rounded-none border-0"
                        placeholderLabel="No thumbnail"
                      />
                    )}
                    <div className="p-4 space-y-1.5">
                      <h3 className="font-display text-sm sm:text-base font-semibold text-[var(--text-primary)] line-clamp-2">
                        {v.title}
                      </h3>
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                        <span className="truncate font-medium text-[var(--accent-sky)]">
                          {v.channelTitle}
                        </span>
                        <span className="font-mono-tabular shrink-0">
                          {formatLocalDateTime(v.publishedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            !youtube?.errorMessage && (
              <div className="surface-card rounded-2xl p-5 text-sm text-[var(--text-secondary)]">
                No YouTube videos loaded yet.
              </div>
            )
          )}
        </section>
      )}
    </div>
  );
}
