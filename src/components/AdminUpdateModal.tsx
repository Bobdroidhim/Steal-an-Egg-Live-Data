import { useEffect, useState } from 'react';
import { Lock, RotateCcw, X } from 'lucide-react';
import {
  THEME_REGISTRY,
  type GameConfigState,
  type ThemeId,
} from '../shared/eggData';

interface AdminUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: GameConfigState;
  onConfigUpdated: (nextConfig: GameConfigState) => void;
}

export function AdminUpdateModal({
  isOpen,
  onClose,
  config,
  onConfigUpdated,
}: AdminUpdateModalProps) {
  const [pinConfigured, setPinConfigured] = useState<boolean | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const [themeId, setThemeId] = useState<ThemeId>(config.activeThemeId);
  const [updateVersion, setUpdateVersion] = useState(config.updateVersion);
  const [updateTitle, setUpdateTitle] = useState(config.updateTitle);
  const [countdownTitle, setCountdownTitle] = useState(config.countdownTitle);
  const [countdownTargetIso, setCountdownTargetIso] = useState(
    config.countdownTargetIso
  );
  const [robloxUniverseId, setRobloxUniverseId] = useState(
    config.robloxUniverseId
  );
  const [highlightsText, setHighlightsText] = useState('');
  const [newEggsJson, setNewEggsJson] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setThemeId(config.activeThemeId);
    setUpdateVersion(config.updateVersion);
    setUpdateTitle(config.updateTitle);
    setCountdownTitle(config.countdownTitle);
    setCountdownTargetIso(config.countdownTargetIso);
    setRobloxUniverseId(config.robloxUniverseId);
    setSaveError(null);
    setAuthError(null);

    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((data: { pinConfigured?: boolean }) => {
        setPinConfigured(Boolean(data.pinConfigured));
      })
      .catch(() => setPinConfigured(true));
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsAuthenticating(true);
    try {
      const endpoint = pinConfigured
        ? '/api/admin/verify-pin'
        : '/api/admin/claim-pin';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setAdminToken(data.token as string);
      setPinConfigured(true);
      setPinInput('');
    } catch {
      setAuthError('Unable to reach server authentication endpoint.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handlePublishPatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSaveError(null);

    let parsedNewEggs: unknown[] = [];
    if (newEggsJson.trim()) {
      try {
        const parsed = JSON.parse(newEggsJson);
        if (!Array.isArray(parsed)) {
          setSaveError('New Eggs JSON must be an array of egg objects.');
          return;
        }
        parsedNewEggs = parsed;
      } catch {
        setSaveError('New Eggs JSON contains invalid syntax.');
        return;
      }
    }

    const highlights = highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/update-patch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          activeThemeId: themeId,
          updateVersion,
          updateTitle,
          countdownTitle,
          countdownTargetIso,
          robloxUniverseId,
          highlights,
          newEggs: parsedNewEggs,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) setAdminToken(null);
        setSaveError(data.error || 'Failed to publish update patch.');
        return;
      }

      onConfigUpdated(data.config as GameConfigState);
      setHighlightsText('');
      setNewEggsJson('');
      onClose();
    } catch {
      setSaveError('Network error while publishing patch.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (!adminToken) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/admin/update-patch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ action: 'reset-default' }),
      });
      const data = await res.json();
      if (res.ok && data.config) {
        onConfigUpdated(data.config as GameConfigState);
        onClose();
      } else {
        setSaveError(data.error || 'Reset failed.');
      }
    } catch {
      setSaveError('Network error while resetting config.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="glass-elevated w-full max-w-2xl rounded-2xl p-6 max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <p className="text-xs font-medium text-[var(--accent-primary)]">
              KV Sync & Live Theme Rebuild
            </p>
            <h2
              id="admin-modal-title"
              className="font-display text-xl font-semibold text-[var(--text-primary)] mt-0.5"
            >
              Admin Update & Auto-Rebuild
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!adminToken ? (
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-[var(--border-hairline)] bg-slate-950/60 p-4">
              <Lock className="h-5 w-5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {pinConfigured === false ? (
                  <>
                    <strong className="text-[var(--text-primary)] block mb-1">
                      First-Run Creator PIN Setup
                    </strong>
                    No <code className="font-mono-tabular">ADMIN_PIN</code> environment variable is configured yet. Choose a creator PIN (4+ characters) to claim admin patch control for this instance.
                  </>
                ) : (
                  <>
                    <strong className="text-[var(--text-primary)] block mb-1">
                      Creator PIN Verification
                    </strong>
                    Enter your creator PIN to unlock live theme switching, patch note publishing, and KV database updates.
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="creator-pin-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {pinConfigured === false ? 'Create Creator PIN' : 'Enter Creator PIN'}
              </label>
              <input
                id="creator-pin-input"
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter PIN (min 4 characters)"
                autoFocus
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            {authError && (
              <p className="text-xs text-[#FB7185]">{authError}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isAuthenticating || pinInput.trim().length < 4}
                className="rounded-lg px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-contrast)',
                }}
              >
                {isAuthenticating
                  ? 'Verifying...'
                  : pinConfigured === false
                    ? 'Claim Creator PIN'
                    : 'Unlock Patch Console'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePublishPatch} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Active Portal Theme
                </label>
                <select
                  value={themeId}
                  onChange={(e) => {
                    const next = e.target.value as ThemeId;
                    setThemeId(next);
                    const preset = THEME_REGISTRY[next];
                    if (preset) {
                      setUpdateTitle(preset.name);
                      setCountdownTitle(preset.countdownTitle);
                      setCountdownTargetIso(preset.countdownTargetIso);
                    }
                  }}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  {Object.values(THEME_REGISTRY).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.updateLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Update Version Label
                </label>
                <input
                  type="text"
                  value={updateVersion}
                  onChange={(e) => setUpdateVersion(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Update Title
                </label>
                <input
                  type="text"
                  value={updateTitle}
                  onChange={(e) => setUpdateTitle(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Roblox Universe ID (Optional)
                </label>
                <input
                  type="text"
                  value={robloxUniverseId}
                  onChange={(e) => setRobloxUniverseId(e.target.value)}
                  placeholder="Numeric Universe ID"
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-sm font-mono-tabular text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Countdown Label
                </label>
                <input
                  type="text"
                  value={countdownTitle}
                  onChange={(e) => setCountdownTitle(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Countdown Target (ISO UTC)
                </label>
                <input
                  type="text"
                  value={countdownTargetIso}
                  onChange={(e) => setCountdownTargetIso(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-sm font-mono-tabular text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Patch Note Highlights (one bullet per line, optional)
              </label>
              <textarea
                rows={3}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                placeholder="Added Trading Plaza portal in Christmas Village&#10;Increased Frostbite base income to $3.4B/s"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Add or Update Eggs JSON Array (optional)
              </label>
              <textarea
                rows={3}
                value={newEggsJson}
                onChange={(e) => setNewEggsJson(e.target.value)}
                placeholder='[{"name": "Glacier Monarch", "rarity": "Divine", "incomePerSec": 32000000000, "oddsPercent": 0.04, "biome": "Krampus Castle"}]'
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-slate-950/75 px-3 py-2 text-xs font-mono-tabular text-[var(--text-primary)]"
              />
            </div>

            {saveError && (
              <p className="text-xs text-[#FB7185]">{saveError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={handleResetDefault}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Update 17 Defaults
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-contrast)',
                  }}
                >
                  {isSaving ? 'Rebuilding Live Site...' : 'Publish & Rebuild Site'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
