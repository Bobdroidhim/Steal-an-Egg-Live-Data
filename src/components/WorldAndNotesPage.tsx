import { useState } from 'react';
import { ExternalLink, Globe, Newspaper, Sparkles, Zap } from 'lucide-react';
import type {
  BiomeItem,
  EventItem,
  MutationItem,
  UpdateNoteItem,
} from '../../worker/types';
import { MediaThumb } from './MediaThumb';

interface WorldAndNotesPageProps {
  biomes: BiomeItem[];
  mutations: MutationItem[];
  events: EventItem[];
  updateNotes: UpdateNoteItem[];
}

type WorldTab = 'biomes' | 'mutations' | 'events' | 'notes';

export function WorldAndNotesPage({
  biomes,
  mutations,
  events,
  updateNotes,
}: WorldAndNotesPageProps) {
  const [activeTab, setActiveTab] = useState<WorldTab>('biomes');

  const tabs: Array<{
    id: WorldTab;
    label: string;
    count: number;
    icon: typeof Globe;
  }> = [
    { id: 'biomes', label: 'Biomes', count: biomes.length, icon: Globe },
    { id: 'mutations', label: 'Mutations', count: mutations.length, icon: Sparkles },
    { id: 'events', label: 'Events', count: events.length, icon: Zap },
    { id: 'notes', label: 'Update Notes', count: updateNotes.length, icon: Newspaper },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Biomes, Mutations, Events & Notes
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Synced directly from Roblox API & Steal An Egg Fandom Wiki (CC-BY-SA)
        </p>
      </div>

      {/* Mobile-friendly scrollable sub-navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <span className="font-mono-tabular opacity-80">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* BIOMES */}
      {activeTab === 'biomes' && (
        <section className="space-y-3">
          {biomes.length === 0 ? (
            <div className="surface-card rounded-2xl p-6 text-sm text-[var(--text-secondary)]">
              No biome entries loaded yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {biomes.map((biome) => (
                <article
                  key={biome.id}
                  className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <MediaThumb
                      src={biome.imageUrl}
                      alt={biome.name}
                      aspectClass="aspect-video"
                      className="w-full"
                      placeholderLabel="No biome picture"
                    />

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                          {biome.name}
                        </h2>
                        {biome.limitedTime && (
                          <span className="text-[11px] font-semibold text-[var(--accent-amber)] shrink-0">
                            Limited
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-[var(--text-muted)] block">
                            Speed Req
                          </span>
                          <span className="font-mono-tabular font-medium text-[var(--accent-primary)]">
                            {biome.speedRequirement || 'Unknown'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--text-muted)] block">
                            Guardian
                          </span>
                          <span className="font-medium text-[var(--text-primary)] truncate block">
                            {biome.guardian || 'None / Unknown'}
                          </span>
                        </div>
                      </div>

                      {biome.description && (
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                          {biome.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-hairline)] pt-2.5">
                    <a
                      href={biome.wikiUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-sky)] hover:underline"
                    >
                      View Biome on Wiki
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* MUTATIONS */}
      {activeTab === 'mutations' && (
        <section className="space-y-3">
          {mutations.length === 0 ? (
            <div className="surface-card rounded-2xl p-6 text-sm text-[var(--text-secondary)]">
              No mutation entries loaded yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {mutations.map((mut) => (
                <article
                  key={mut.id}
                  className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5">
                    <MediaThumb
                      src={mut.imageUrl}
                      alt={mut.name}
                      className="h-20 w-20 shrink-0"
                      placeholderLabel="No picture"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                        {mut.name}
                      </h2>
                      <div className="font-mono-tabular text-sm font-bold text-[var(--accent-amber)]">
                        {mut.multiplierText || 'Multiplier: Unknown'}
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                        {mut.description || 'Details not listed on wiki table.'}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-hairline)] pt-2.5">
                    <a
                      href={mut.wikiUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-sky)] hover:underline"
                    >
                      Mutations Guide
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* EVENTS */}
      {activeTab === 'events' && (
        <section className="space-y-3">
          {events.length === 0 ? (
            <div className="surface-card rounded-2xl p-6 text-sm text-[var(--text-secondary)]">
              No events currently listed in the Events wiki category.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => (
                <article
                  key={ev.id}
                  className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <MediaThumb
                      src={ev.imageUrl}
                      alt={ev.title}
                      aspectClass="aspect-video"
                      className="w-full"
                      placeholderLabel="No event picture"
                    />
                    <div className="space-y-1">
                      <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                        {ev.title}
                      </h2>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                        {ev.summary || 'Summary not available on wiki page.'}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-hairline)] pt-2.5">
                    <a
                      href={ev.wikiUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-sky)] hover:underline"
                    >
                      Read Event Page
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* UPDATE NOTES */}
      {activeTab === 'notes' && (
        <section className="space-y-3">
          {updateNotes.length === 0 ? (
            <div className="surface-card rounded-2xl p-6 text-sm text-[var(--text-secondary)]">
              No update notes found yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {updateNotes.map((note) => {
                const formattedTime = note.timestamp
                  ? new Date(note.timestamp).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Unknown date';

                return (
                  <article
                    key={note.id}
                    className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span
                          className={`font-semibold ${
                            note.source === 'roblox'
                              ? 'text-[var(--accent-primary)]'
                              : 'text-[var(--accent-sky)]'
                          }`}
                        >
                          {note.source === 'roblox' ? 'Roblox API' : 'Fandom Wiki'}
                        </span>
                        <span className="font-mono-tabular text-[var(--text-muted)]">
                          {formattedTime}
                        </span>
                      </div>

                      <h2 className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)]">
                        {note.title}
                      </h2>

                      <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                        {note.summary}
                      </p>
                    </div>

                    {note.url && (
                      <div className="border-t border-[var(--border-hairline)] pt-2.5">
                        <a
                          href={note.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-sky)] hover:underline"
                        >
                          Open Source
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
