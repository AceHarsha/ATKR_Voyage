'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Check,
  Copy,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useVoyage } from '@/components/providers/VoyageProvider';
import {
  CATEGORY_LABELS,
  getDailyRecommendation,
  SEED_RESOURCES,
} from '@/lib/seeds/resources';
import { isSafeHttpUrl } from '@/lib/validation';
import type { ResourceCategory, SkillLevel } from '@/lib/types';

type CategoryFilter = ResourceCategory | 'all' | 'favorites';

const RECOMMENDABLE_CATEGORIES: Array<Exclude<ResourceCategory, 'exam_sources'>> = [
  'programming',
  'mathematics',
  'computation',
  'quant',
  'varc',
  'lrdi',
  'communication',
  'development',
  'fcc',
];

function ResourcesContent() {
  const searchParams = useSearchParams();
  const {
    ready,
    workspace,
    todayLocalDate,
    saveBookmarkEntry,
    logPracticeOutcome,
  } = useVoyage();

  const initialCat = searchParams.get('category') as CategoryFilter | null;
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(
    initialCat ?? 'all'
  );
  const [levelFilter, setLevelFilter] = useState<SkillLevel | 'all'>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Recommendation state
  const [recCategory, setRecCategory] = useState<
    Exclude<ResourceCategory, 'exam_sources'>
  >(
    initialCat &&
      initialCat !== 'all' &&
      initialCat !== 'favorites' &&
      initialCat !== 'exam_sources'
      ? initialCat
      : 'programming'
  );
  const [recRefreshOffset, setRecRefreshOffset] = useState(0);
  const [recDifficulty, setRecDifficulty] = useState<SkillLevel>(
    workspace?.profile.preferences.difficulty ?? 'beginner'
  );
  const [showAnswer, setShowAnswer] = useState(false);

  // Log practice outcome state
  const [outcomeTitle, setOutcomeTitle] = useState('');
  const [outcomeUrl, setOutcomeUrl] = useState('');
  const [outcomeStatus, setOutcomeStatus] = useState<
    'solved' | 'revisit' | 'attempted'
  >('solved');
  const [outcomeNotes, setOutcomeNotes] = useState('');
  const [outcomeError, setOutcomeError] = useState<string | null>(null);

  // Add custom bookmark modal
  const [showAddBookmark, setShowAddBookmark] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customCat, setCustomCat] = useState<ResourceCategory>('programming');
  const [customLevel, setCustomLevel] = useState<SkillLevel>('beginner');
  const [customNotes, setCustomNotes] = useState('');
  const [customErr, setCustomErr] = useState<string | null>(null);

  // Note editing per resource
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const recommendation = useMemo(() => {
    const lang = workspace?.profile.preferences.language ?? 'both';
    return getDailyRecommendation({
      category: recCategory,
      localDate: todayLocalDate || '2026-01-05',
      difficulty: recDifficulty,
      language: lang,
      refreshOffset: recRefreshOffset,
    });
  }, [
    recCategory,
    todayLocalDate,
    recDifficulty,
    workspace?.profile.preferences.language,
    recRefreshOffset,
  ]);

  const combinedItems = useMemo(() => {
    const bookmarks = (workspace?.resourceBookmarks ?? []).filter(
      (b) => !b.archivedAt
    );
    const bySeedId = new Map(
      bookmarks.filter((b) => b.seedResourceId).map((b) => [b.seedResourceId!, b])
    );

    const seedItems = SEED_RESOURCES.map((seed) => {
      const bm = bySeedId.get(seed.id);
      return {
        key: seed.id,
        seedResourceId: seed.id,
        bookmarkId: bm?.id,
        name: seed.name,
        url: bm?.url ?? seed.url,
        category: seed.category,
        level: seed.level,
        access: seed.access,
        description: seed.description,
        favorite: bm?.favorite ?? false,
        notes: bm?.notes ?? '',
        isCustom: false,
      };
    });

    const customItems = bookmarks
      .filter((b) => !b.seedResourceId)
      .map((b) => ({
        key: b.id,
        seedResourceId: null,
        bookmarkId: b.id,
        name: b.title,
        url: b.url,
        category: b.category,
        level: b.level,
        access: 'free' as const,
        description: 'Personal custom resource',
        favorite: b.favorite,
        notes: b.notes,
        isCustom: true,
      }));

    const all = [...customItems, ...seedItems];
    return all.filter((item) => {
      if (categoryFilter === 'favorites' && !item.favorite) return false;
      if (
        categoryFilter !== 'all' &&
        categoryFilter !== 'favorites' &&
        item.category !== categoryFilter
      ) {
        return false;
      }
      if (levelFilter !== 'all' && item.level !== levelFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.notes.toLowerCase().includes(q) ||
          CATEGORY_LABELS[item.category].toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [workspace?.resourceBookmarks, categoryFilter, levelFilter, search]);

  if (!ready || !workspace) {
    return (
      <AppShell title="Resource Hub">
        <div className="h-48 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </AppShell>
    );
  }

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSafeHttpUrl(customUrl)) {
      setCustomErr('Enter a valid http:// or https:// URL.');
      return;
    }
    setCustomErr(null);
    await saveBookmarkEntry({
      title: customTitle,
      url: customUrl,
      category: customCat,
      level: customLevel,
      favorite: true,
      notes: customNotes,
    });
    setCustomTitle('');
    setCustomUrl('');
    setCustomNotes('');
    setShowAddBookmark(false);
  };

  const handleRecordOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outcomeTitle.trim()) return;
    if (outcomeUrl.trim() && !isSafeHttpUrl(outcomeUrl)) {
      setOutcomeError('Outcome URL must start with http:// or https://');
      return;
    }
    setOutcomeError(null);
    await logPracticeOutcome({
      localDate: todayLocalDate,
      category: recCategory,
      title: outcomeTitle,
      url: outcomeUrl.trim() || null,
      outcome: outcomeStatus,
      notes: outcomeNotes,
    });
    setOutcomeTitle('');
    setOutcomeUrl('');
    setOutcomeNotes('');
  };

  return (
    <AppShell
      title="Resource Hub"
      subtitle="Curated learning platforms, deterministic topic rotation, and personal bookmarks"
      actions={
        <button
          type="button"
          onClick={() => setShowAddBookmark(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--color-primary-solid)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Custom Link
        </button>
      }
    >
      <div className="space-y-6">
        {/* Daily Recommendation Engine */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[var(--color-primary)]" />
              <div>
                <h2 className="text-base font-semibold">
                  Daily Practice Recommendation
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Deterministic topic rotation for {todayLocalDate}. Opening an
                  external resource never marks a task complete automatically.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="rec-cat">
                Recommendation category
              </label>
              <select
                id="rec-cat"
                value={recCategory}
                onChange={(e) => {
                  setRecCategory(
                    e.target.value as Exclude<ResourceCategory, 'exam_sources'>
                  );
                  setShowAnswer(false);
                }}
                className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium"
              >
                {RECOMMENDABLE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="rec-diff">
                Difficulty level
              </label>
              <select
                id="rec-diff"
                value={recDifficulty}
                onChange={(e) => setRecDifficulty(e.target.value as SkillLevel)}
                className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium capitalize"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="mixed">Mixed</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  setRecRefreshOffset((n) => n + 1);
                  setShowAnswer(false);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium hover:border-[var(--color-primary)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Rotate
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                Today&apos;s Topic: {recommendation.topic}
              </p>
              <p className="mt-1.5 text-sm text-[var(--text-primary)]">
                {recommendation.instruction}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Suggested Platform: {recommendation.resource.name}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {recommendation.resource.level} •{' '}
                    {recommendation.resource.access === 'limited-free'
                      ? 'Limited free tier'
                      : 'Free access'}
                  </p>
                </div>
                {isSafeHttpUrl(recommendation.resource.url) && (
                  <a
                    href={recommendation.resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--color-primary-solid)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                  >
                    Open Platform
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              {recommendation.prompt && (
                <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                  <p className="text-xs font-medium text-[var(--text-primary)]">
                    {recommendation.prompt.question}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAnswer((v) => !v)}
                    className="mt-2 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                  >
                    {showAnswer ? 'Hide reviewed answer' : 'Show reviewed answer'}
                  </button>
                  {showAnswer && (
                    <p className="mt-1.5 text-xs text-[var(--color-success)]">
                      {recommendation.prompt.answer}
                    </p>
                  )}
                </div>
              )}
            </div>

            <form
              onSubmit={handleRecordOutcome}
              className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                Record Practice Question &amp; Outcome
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  required
                  value={outcomeTitle}
                  onChange={(e) => setOutcomeTitle(e.target.value)}
                  placeholder="Question or exercise title"
                  aria-label="Practice question title"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                />
                <select
                  value={outcomeStatus}
                  onChange={(e) =>
                    setOutcomeStatus(
                      e.target.value as 'solved' | 'revisit' | 'attempted'
                    )
                  }
                  aria-label="Practice outcome"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                >
                  <option value="solved">Solved</option>
                  <option value="attempted">Attempted</option>
                  <option value="revisit">Needs Revisit</option>
                </select>
              </div>
              <input
                type="url"
                value={outcomeUrl}
                onChange={(e) => setOutcomeUrl(e.target.value)}
                placeholder="Question URL (optional https://...)"
                aria-label="Practice question URL"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
              />
              {outcomeError && (
                <p className="text-xs text-[var(--color-danger)]">
                  {outcomeError}
                </p>
              )}
              <div className="flex items-center gap-2">
                <input
                  value={outcomeNotes}
                  onChange={(e) => setOutcomeNotes(e.target.value)}
                  placeholder="Takeaway or time complexity note"
                  aria-label="Practice notes"
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] rounded-xl bg-[var(--color-primary-solid)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                >
                  Save Outcome
                </button>
              </div>
              {workspace.practiceOutcomes.length > 0 && (
                <div className="pt-1 text-[11px] text-[var(--text-secondary)]">
                  Latest:{' '}
                  {
                    workspace.practiceOutcomes[
                      workspace.practiceOutcomes.length - 1
                    ].title
                  }{' '}
                  (
                  {
                    workspace.practiceOutcomes[
                      workspace.practiceOutcomes.length - 1
                    ].outcome
                  }
                  )
                </div>
              )}
            </form>
          </div>
        </section>

        {/* Search & Filters */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search platforms, topics, or personal notes…"
                aria-label="Search learning resources"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm"
              />
            </div>

            <select
              value={levelFilter}
              onChange={(e) =>
                setLevelFilter(e.target.value as SkillLevel | 'all')
              }
              aria-label="Filter by difficulty"
              className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm"
            >
              <option value="all">All difficulties</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category filter">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[38px] rounded-xl px-3 text-xs font-medium ${
                categoryFilter === 'all'
                  ? 'bg-[var(--color-primary-solid)] text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              All ({SEED_RESOURCES.length})
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('favorites')}
              className={`min-h-[38px] rounded-xl px-3 text-xs font-medium ${
                categoryFilter === 'favorites'
                  ? 'bg-[var(--color-primary-solid)] text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              Favorites
            </button>
            {(Object.keys(CATEGORY_LABELS) as ResourceCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[38px] rounded-xl px-3 text-xs font-medium ${
                  categoryFilter === cat
                    ? 'bg-[var(--color-primary-solid)] text-white'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </section>

        {/* Resource Grid */}
        {combinedItems.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            No matching resources found. Clear filters or add a custom URL.
          </div>
        ) : (
          <section
            aria-label="Resource catalog"
            className="grid gap-3 md:grid-cols-2 xl:grid-cols-3"
          >
            {combinedItems.map((item) => {
              const safeUrl = isSafeHttpUrl(item.url);
              const isEditing = editingNoteId === item.key;

              return (
                <article
                  key={item.key}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                            {item.name}
                          </h3>
                          {item.access === 'limited-free' && (
                            <span className="rounded-full bg-[var(--color-warning)]/15 px-2 py-0.5 text-[10px] font-medium text-[var(--color-warning)]">
                              Limited Free
                            </span>
                          )}
                          {item.isCustom && (
                            <span className="rounded-full bg-[var(--color-primary)]/15 px-2 py-0.5 text-[10px] font-medium text-[var(--color-primary)]">
                              Custom
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] capitalize">
                          {CATEGORY_LABELS[item.category]} • {item.level}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={
                          item.favorite
                            ? `Remove ${item.name} from favorites`
                            : `Favorite ${item.name}`
                        }
                        onClick={() =>
                          void saveBookmarkEntry({
                            id: item.bookmarkId,
                            seedResourceId: item.seedResourceId,
                            title: item.name,
                            url: item.url,
                            category: item.category,
                            level: item.level,
                            favorite: !item.favorite,
                            notes: item.notes,
                          })
                        }
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[var(--color-warning)] hover:bg-[var(--bg-elevated)]"
                      >
                        <Star
                          className="h-4 w-4"
                          fill={item.favorite ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    <p className="mt-2 text-xs text-[var(--text-secondary)]">
                      {item.description}
                    </p>

                    {item.notes && !isEditing && (
                      <p className="mt-2 rounded-lg bg-[var(--bg-elevated)] p-2 text-xs text-[var(--text-primary)]">
                        Note: {item.notes}
                      </p>
                    )}

                    {isEditing && (
                      <div className="mt-2 space-y-2">
                        <textarea
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Personal note or progress checkpoint"
                          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await saveBookmarkEntry({
                                id: item.bookmarkId,
                                seedResourceId: item.seedResourceId,
                                title: item.name,
                                url: item.url,
                                category: item.category,
                                level: item.level,
                                favorite: item.favorite,
                                notes: noteDraft,
                              });
                              setEditingNoteId(null);
                            }}
                            className="min-h-[36px] rounded-lg bg-[var(--color-primary-solid)] px-3 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                          >
                            Save Note
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="min-h-[36px] rounded-lg border border-[var(--border-subtle)] px-3 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopy(item.key, item.url)}
                        aria-label={`Copy link for ${item.name}`}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {copiedId === item.key ? (
                          <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedId === item.key ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(item.key);
                          setNoteDraft(item.notes);
                        }}
                        className="min-h-[38px] rounded-xl border border-[var(--border-subtle)] px-2.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        Note
                      </button>
                    </div>

                    {safeUrl && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--color-primary)]/15 px-3 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary)]/25"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {/* Add Custom Bookmark Modal */}
      {showAddBookmark && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-bookmark-title"
        >
          <form
            onSubmit={handleAddCustom}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-bookmark-title" className="text-base font-semibold">
                Add Custom Learning Resource
              </h2>
              <button
                type="button"
                onClick={() => setShowAddBookmark(false)}
                aria-label="Close"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label htmlFor="bm-title" className="block text-xs font-medium">
                Title
              </label>
              <input
                id="bm-title"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., CSES Problem Set"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bm-url" className="block text-xs font-medium">
                URL (https://...)
              </label>
              <input
                id="bm-url"
                type="url"
                required
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://cses.fi/problemset/"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
              {customErr && (
                <p className="mt-1 text-xs text-[var(--color-danger)]">
                  {customErr}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="bm-cat" className="block text-xs font-medium">
                  Category
                </label>
                <select
                  id="bm-cat"
                  value={customCat}
                  onChange={(e) =>
                    setCustomCat(e.target.value as ResourceCategory)
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2 text-sm"
                >
                  {(Object.keys(CATEGORY_LABELS) as ResourceCategory[]).map(
                    (c) => (
                      <option key={c} value={c}>
                        {CATEGORY_LABELS[c]}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="bm-level" className="block text-xs font-medium">
                  Level
                </label>
                <select
                  id="bm-level"
                  value={customLevel}
                  onChange={(e) => setCustomLevel(e.target.value as SkillLevel)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2 text-sm"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="bm-notes" className="block text-xs font-medium">
                Notes
              </label>
              <textarea
                id="bm-notes"
                rows={2}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddBookmark(false)}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[var(--color-primary-solid)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
              >
                Save Resource
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}

export default function ResourcesPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Resource Hub">
          <div className="h-48 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        </AppShell>
      }
    >
      <ResourcesContent />
    </Suspense>
  );
}
