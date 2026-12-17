import { useMemo, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Download,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  formatMoneyPerSec,
  RARITY_STYLES,
  type EggEntry,
  type ThemeConfig,
} from '../shared/eggData';
import type { CustomBuildEntry } from './MutationCustomizer';

export interface RobloxProfileData {
  id: number;
  name: string;
  displayName: string;
  description: string;
  created: string | null;
  isBanned: boolean;
  hasVerifiedBadge: boolean;
  avatarUrl: string | null;
}

interface RobloxProfileSectionProps {
  eggs: EggEntry[];
  theme: ThemeConfig;
  profile: RobloxProfileData | null;
  onProfileLoaded: (profile: RobloxProfileData) => void;
  ownedEggIds: string[];
  onToggleOwned: (eggId: string) => void;
  customTeam: CustomBuildEntry[];
  onRemoveCustomPet: (uid: string) => void;
  cursedBells: number;
  onSyncFromServerProfile: (data: {
    ownedEggIds: string[];
    cursedBells: number;
  }) => void;
}

export function RobloxProfileSection({
  eggs,
  theme,
  profile,
  onProfileLoaded,
  ownedEggIds,
  onToggleOwned,
  customTeam,
  onRemoveCustomPet,
  cursedBells,
  onSyncFromServerProfile,
}: RobloxProfileSectionProps) {
  const [query, setQuery] = useState(profile?.name || '');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const ownedEggs = useMemo(() => {
    const ownedSet = new Set(ownedEggIds);
    return eggs
      .filter((e) => ownedSet.has(e.id))
      .sort((a, b) => b.incomePerSec - a.incomePerSec);
  }, [eggs, ownedEggIds]);

  const totalBaseTeamIncome = useMemo(
    () => ownedEggs.reduce((sum, e) => sum + e.incomePerSec, 0),
    [ownedEggs]
  );

  const totalCustomTeamIncome = useMemo(
    () => customTeam.reduce((sum, p) => sum + p.modifiedIncomePerSec, 0),
    [customTeam]
  );

  const combinedTeamIncome = totalCustomTeamIncome + totalBaseTeamIncome;

  const rarestOwned = useMemo(() => {
    return ownedEggs.filter((e) =>
      ['Secret', 'Eternal', 'Divine'].includes(e.rarity)
    );
  }, [ownedEggs]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setErrorMsg('Enter a Roblox username or User ID.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setSyncMessage(null);

    try {
      const res = await fetch(
        `/api/roblox/profile?query=${encodeURIComponent(trimmed)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not find that Roblox account.');
        return;
      }

      const loaded = data as RobloxProfileData;
      onProfileLoaded(loaded);

      // Check if KV has a synced collection for this Roblox User ID
      try {
        const kvRes = await fetch(`/api/profile/${loaded.id}`);
        if (kvRes.ok) {
          const kvJson = await kvRes.json();
          if (kvJson.profile && Array.isArray(kvJson.profile.ownedEggIds)) {
            onSyncFromServerProfile({
              ownedEggIds: kvJson.profile.ownedEggIds,
              cursedBells: Number(kvJson.profile.cursedBells) || 0,
            });
            setSyncMessage('Loaded synced egg collection from server KV.');
          }
        }
      } catch {
        // Local storage collection remains intact
      }
    } catch {
      setErrorMsg('Network error while looking up Roblox profile.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLookup = (sampleName: string) => {
    setQuery(sampleName);
    setErrorMsg(null);
    setSyncMessage(null);
    setIsLoading(true);
    fetch(`/api/roblox/profile?query=${encodeURIComponent(sampleName)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Lookup failed');
        onProfileLoaded(data as RobloxProfileData);
      })
      .catch((err: unknown) => {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load Roblox profile.'
        );
      })
      .finally(() => setIsLoading(false));
  };

  const handleSyncToServer = async () => {
    if (!profile) return;
    setSyncMessage(null);
    try {
      const res = await fetch('/api/profile/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: String(profile.id),
          username: profile.name,
          displayName: profile.displayName,
          ownedEggIds,
          cursedBells,
          favoriteEggId: ownedEggs[0]?.id,
        }),
      });
      if (res.ok) {
        setSyncMessage('Collection synced to KV store.');
      } else {
        setSyncMessage('Saved locally; server sync unavailable.');
      }
    } catch {
      setSyncMessage('Saved locally; server sync unavailable.');
    }
  };

  const handleCopyFlexSummary = async () => {
    const playerLabel = profile
      ? `${profile.displayName} (@${profile.name} · ID ${profile.id})`
      : 'Steal an Egg Collector';
    const topPets = [
      ...customTeam.map(
        (c) => `${c.mutationName} ${c.eggName} (${formatMoneyPerSec(c.modifiedIncomePerSec)})`
      ),
      ...ownedEggs
        .slice(0, 4)
        .map((e) => `${e.name} [${e.rarity}] (${formatMoneyPerSec(e.incomePerSec)})`),
    ].slice(0, 4);

    const text = [
      `EggPulse Flex Card — ${playerLabel}`,
      `Theme: ${theme.updateLabel}`,
      `Total Team Income: ${formatMoneyPerSec(combinedTeamIncome)}`,
      `Index Completion: ${ownedEggs.length}/${eggs.length} Eggs · Cursed Bells: ${cursedBells.toLocaleString('en-US')}`,
      topPets.length > 0 ? `Top Pets: ${topPets.join(' | ')}` : 'Top Pets: Building roster',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadFlexPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    const grad = ctx.createLinearGradient(0, 0, 1080, 600);
    grad.addColorStop(0, '#070B1A');
    grad.addColorStop(1, '#101D3D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 600);

    // Hairline border
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.32)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 1032, 552);

    // Header text
    ctx.fillStyle = theme.accentPrimary;
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`EGGPULSE · ${theme.updateLabel.toUpperCase()}`, 56, 76);

    ctx.fillStyle = '#F1F5F9';
    ctx.font = '700 44px "Bricolage Grotesque", sans-serif';
    ctx.fillText(
      profile ? profile.displayName : 'Collector Flex Card',
      56,
      140
    );

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText(
      profile ? `@${profile.name} · ID ${profile.id}` : 'Steal an Egg Profile',
      56,
      178
    );

    // Main income block
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(56, 224, 968, 128);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.strokeRect(56, 224, 968, 128);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TOTAL TEAM INCOME', 84, 266);

    ctx.fillStyle = theme.accentPrimary;
    ctx.font = '700 48px "JetBrains Mono", monospace';
    ctx.fillText(formatMoneyPerSec(combinedTeamIncome), 84, 324);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText(
      `Index: ${ownedEggs.length}/${eggs.length}   ·   Bells: ${cursedBells.toLocaleString('en-US')}`,
      540,
      320
    );

    // Top Pets list
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('RAREST & FEATURED ROSTER', 56, 404);

    const showcaseList = [
      ...customTeam.map((c) => `${c.mutationName} ${c.eggName} — ${formatMoneyPerSec(c.modifiedIncomePerSec)}`),
      ...ownedEggs.map((e) => `${e.name} (${e.rarity}) — ${formatMoneyPerSec(e.incomePerSec)}`),
    ].slice(0, 4);

    if (showcaseList.length === 0) {
      ctx.fillStyle = '#64748B';
      ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Mark owned eggs in the Index or add mutated pets to populate your roster.', 56, 446);
    } else {
      showcaseList.forEach((line, idx) => {
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '500 22px "JetBrains Mono", monospace';
        ctx.fillText(`0${idx + 1}. ${line}`, 56, 446 + idx * 34);
      });
    }

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `eggpulse-flex-${profile ? profile.name : 'collector'}.png`;
    a.click();
  };

  return (
    <section id="profile" className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)]">
            Live Roblox Users & Thumbnails API Lookup
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1 text-balance">
            Player Profile, Inventory & Flex Card
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
          <span>Try sample:</span>
          {['Roblox', 'Builderman'].map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => handleQuickLookup(name)}
              className="rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {/* Lookup Bar */}
      <form onSubmit={handleLookup} className="glass-surface rounded-xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Roblox Username or User ID (e.g. Roblox or 1)"
              aria-label="Roblox Username or User ID"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/70 py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-lg px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-contrast)',
            }}
          >
            {isLoading ? 'Fetching Profile...' : 'Load Roblox Profile'}
          </button>
        </div>

        {errorMsg && (
          <p className="mt-3 text-xs text-[#FB7185]">{errorMsg}</p>
        )}
        {syncMessage && (
          <p className="mt-3 text-xs text-[var(--accent-primary)]">{syncMessage}</p>
        )}
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Shareable Roblox Profile Flex Card */}
        <div className="glass-elevated rounded-xl p-6 lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {profile?.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={`${profile.displayName} Roblox Avatar`}
                    referrerPolicy="no-referrer"
                    className="h-20 w-20 rounded-xl border border-[var(--border-strong)] bg-slate-950 object-cover shrink-0"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-slate-950/70 text-[var(--text-muted)] shrink-0">
                    <UserCheck className="h-8 w-8" />
                  </div>
                )}

                <div className="min-w-0">
                  <div className="text-xs text-[var(--accent-primary)] font-medium truncate">
                    {theme.updateLabel} · Flex Card
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)] truncate mt-0.5">
                    {profile ? profile.displayName : 'Unlinked Collector'}
                  </h3>
                  <div className="font-mono-tabular text-xs text-[var(--text-muted)] mt-0.5">
                    {profile
                      ? `@${profile.name} · ID ${profile.id}${
                          profile.created
                            ? ` · Joined ${new Date(profile.created).getFullYear()}`
                            : ''
                        }`
                      : 'Search a Roblox username above to attach your avatar'}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-y border-[var(--border-hairline)] py-4">
              <div>
                <span className="text-xs text-[var(--text-muted)] block">
                  Total Team $/s
                </span>
                <span className="font-mono-tabular text-xl sm:text-2xl font-semibold text-[var(--accent-primary)]">
                  {formatMoneyPerSec(combinedTeamIncome)}
                </span>
              </div>
              <div>
                <span className="text-xs text-[var(--text-muted)] block">
                  Index Owned
                </span>
                <span className="font-mono-tabular text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                  {ownedEggs.length}/{eggs.length}
                </span>
              </div>
              <div>
                <span className="text-xs text-[var(--text-muted)] block">
                  Secrets / Divines
                </span>
                <span className="font-mono-tabular text-xl sm:text-2xl font-semibold text-[#FDE047]">
                  {rarestOwned.length}
                </span>
              </div>
            </div>

            {/* Rarest Owned Showcase */}
            <div className="space-y-2.5">
              <span className="text-xs font-medium text-[var(--text-secondary)] block">
                Top Owned & Mutated Roster
              </span>
              {customTeam.length === 0 && ownedEggs.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Mark eggs as owned in the Index or add mutated pets from the Customizer to showcase your top earners here.
                </p>
              ) : (
                <div className="space-y-2">
                  {customTeam.slice(0, 3).map((item) => (
                    <div
                      key={item.uid}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[var(--border-hairline)]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="font-semibold shrink-0"
                          style={{ color: RARITY_STYLES[item.rarity].color }}
                        >
                          {item.rarity}
                        </span>
                        <span className="text-[var(--text-primary)] font-medium truncate">
                          {item.mutationName} {item.eggName} ({item.sizeName})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-tabular text-[var(--accent-primary)]">
                          {formatMoneyPerSec(item.modifiedIncomePerSec)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveCustomPet(item.uid)}
                          aria-label={`Remove ${item.eggName}`}
                          className="text-[var(--text-muted)] hover:text-[#FB7185] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {ownedEggs.slice(0, 4).map((egg) => (
                    <div
                      key={egg.id}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[var(--border-hairline)] last:border-b-0"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="font-semibold shrink-0"
                          style={{ color: RARITY_STYLES[egg.rarity].color }}
                        >
                          {egg.rarity}
                        </span>
                        <span className="text-[var(--text-primary)] truncate">
                          {egg.name}
                        </span>
                        <span className="text-[var(--text-muted)] hidden sm:inline">
                          · {egg.biome}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-[var(--text-secondary)] shrink-0">
                        {formatMoneyPerSec(egg.incomePerSec)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleCopyFlexSummary}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-solid)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedSummary ? 'Copied Summary' : 'Copy Flex Summary'}
            </button>

            <button
              type="button"
              onClick={handleDownloadFlexPng}
              className="inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-contrast)',
              }}
            >
              <Download className="h-3.5 w-3.5" />
              Download Flex PNG
            </button>

            {profile && (
              <button
                type="button"
                onClick={handleSyncToServer}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                Sync to KV
              </button>
            )}
          </div>
        </div>

        {/* Personal Egg Checklist Manager */}
        <div className="glass-surface rounded-xl p-6 lg:col-span-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-xs text-[var(--text-muted)] block">
                Saved Automatically to Browser & Optional KV
              </span>
              <h3 className="font-display text-xl font-semibold text-[var(--text-primary)] mt-0.5">
                Quick Collection Checklist
              </h3>
            </div>
            <span className="font-mono-tabular text-xs text-[var(--accent-primary)]">
              {Math.round((ownedEggs.length / Math.max(1, eggs.length)) * 100)}% Complete
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-[360px] overflow-y-auto pr-1">
            {eggs.map((egg) => {
              const checked = ownedEggIds.includes(egg.id);
              const rStyle = RARITY_STYLES[egg.rarity];
              return (
                <button
                  key={egg.id}
                  type="button"
                  onClick={() => onToggleOwned(egg.id)}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                    checked
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                      : 'border-[var(--border-hairline)] bg-slate-950/45 hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {egg.name}
                    </div>
                    <div className="text-[11px] truncate">
                      <span style={{ color: rStyle.color }}>{egg.rarity}</span>
                      <span className="text-[var(--text-muted)]"> · {egg.biome}</span>
                    </div>
                  </div>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded border shrink-0 ${
                      checked
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)]'
                        : 'border-[var(--border-hairline)] text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
