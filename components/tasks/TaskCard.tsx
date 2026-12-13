'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Minus,
  Plus,
  SlidersHorizontal,
  Timer,
  Trash2,
} from 'lucide-react';
import { TaskIcon } from '@/components/ui/TaskIcon';
import { isSafeHttpUrl } from '@/lib/validation';
import type { DailyLog, TaskTemplate } from '@/lib/types';

interface TaskCardProps {
  template: TaskTemplate;
  log: DailyLog | null;
  completed: boolean;
  partialFraction: number;
  localDate: string;
  disabled?: boolean;
  compact?: boolean;
  onIncrement: (delta: number) => Promise<void>;
  onSetCount: (count: number) => Promise<void>;
  onToggleRequirement: (reqId: string) => Promise<void>;
  onSaveMeta?: (notes: string, evidenceUrl: string | null) => Promise<void>;
  onEditFutureTarget?: () => void;
  onArchiveOptional?: () => void;
}

export function TaskCard({
  template,
  log,
  completed,
  partialFraction,
  disabled = false,
  compact = false,
  onIncrement,
  onSetCount,
  onToggleRequirement,
  onSaveMeta,
  onEditFutureTarget,
  onArchiveOptional,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [notesDraft, setNotesDraft] = useState(log?.notes ?? '');
  const [urlDraft, setUrlDraft] = useState(log?.evidenceUrl ?? '');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [countInput, setCountInput] = useState(String(log?.actualCount ?? 0));
  const [savingMeta, setSavingMeta] = useState(false);

  const actualCount = log?.actualCount ?? 0;
  const reqState = log?.requirementState ?? {};
  const pct = Math.round(partialFraction * 100);

  const handleOpenDetails = () => {
    setNotesDraft(log?.notes ?? '');
    setUrlDraft(log?.evidenceUrl ?? '');
    setCountInput(String(log?.actualCount ?? 0));
    setUrlError(null);
    setExpanded((v) => !v);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveMeta) return;
    const trimmedUrl = urlDraft.trim();
    if (trimmedUrl && !isSafeHttpUrl(trimmedUrl)) {
      setUrlError('Evidence link must start with http:// or https://');
      return;
    }
    setUrlError(null);
    setSavingMeta(true);
    try {
      await onSaveMeta(notesDraft, trimmedUrl || null);
      setExpanded(false);
    } finally {
      setSavingMeta(false);
    }
  };

  return (
    <article
      className={`rounded-2xl border p-4 transition-colors ${
        completed
          ? 'border-[var(--color-success)]/50 bg-[var(--bg-surface)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
      }`}
      data-testid={`task-card-${template.stableTaskKey}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              completed
                ? 'border-[var(--color-success)]/40 bg-[var(--color-success)]/15 text-[var(--color-success)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--color-primary)]'
            }`}
          >
            {completed ? (
              <Check className="h-5 w-5" aria-hidden="true" />
            ) : (
              <TaskIcon name={template.icon} className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {template.title}
              </h3>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  completed
                    ? 'bg-[var(--color-success)]/15 text-[var(--color-success)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {completed ? 'Completed' : 'Pending'}
              </span>
              {!template.isCore && (
                <span className="rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--color-primary)]">
                  Optional
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {template.instruction} • {template.plannedMinutes} min target
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right tabular-nums">
          {template.mode !== 'checklist' ? (
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {actualCount}/{template.targetCount}{' '}
              <span className="text-xs font-normal text-[var(--text-secondary)]">
                {template.unit}
              </span>
            </p>
          ) : (
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {
                template.requirementSchema.filter((r) => Boolean(reqState[r.id]))
                  .length
              }
              /{template.requirementSchema.length}{' '}
              <span className="text-xs font-normal text-[var(--text-secondary)]">
                checks
              </span>
            </p>
          )}
          <p className="text-[11px] text-[var(--text-secondary)]">{pct}%</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${template.title} progress ${pct} percent`}
      >
        <div
          className={`h-full transition-[width] duration-200 ${
            completed ? 'bg-[var(--color-success)]' : 'bg-[var(--color-primary)]'
          }`}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>

      {/* Controls */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {(template.mode === 'counter' || template.mode === 'composite') && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={disabled || actualCount <= 0}
                onClick={() => void onIncrement(-1)}
                aria-label={`Decrease ${template.title} count`}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--color-primary)] disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => void onIncrement(1)}
                aria-label={`Add 1 to ${template.title}`}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[var(--color-primary-solid)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)] disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                <span>Add 1</span>
              </button>
            </div>
          )}

          {template.requirementSchema.map((req) => {
            const checked = Boolean(reqState[req.id]);
            return (
              <button
                key={req.id}
                type="button"
                disabled={disabled}
                role="checkbox"
                aria-checked={checked}
                onClick={() => void onToggleRequirement(req.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors disabled:opacity-40 ${
                  checked
                    ? 'border-[var(--color-success)] bg-[var(--color-success)]/15 text-[var(--color-success)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--color-primary)]'
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded border ${
                    checked
                      ? 'border-[var(--color-success-solid)] bg-[var(--color-success-solid)] text-white'
                      : 'border-[var(--text-secondary)]'
                  }`}
                >
                  {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                </span>
                <span>{req.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/focus?task=${encodeURIComponent(template.stableTaskKey)}`}
            aria-label={`Start focus timer for ${template.title}`}
            title="Start focus timer"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Timer className="h-4 w-4" />
          </Link>
          <Link
            href={`/resources?category=${encodeURIComponent(template.resourceCategory)}`}
            aria-label={`Open resources for ${template.title}`}
            title="Open resources"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
          {!compact && (
            <button
              type="button"
              onClick={handleOpenDetails}
              aria-expanded={expanded}
              aria-label={`Details and notes for ${template.title}`}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {expanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Expanded Details / Exact Entry / Notes / Evidence / Future Target */}
      {!compact && expanded && (
        <form
          onSubmit={handleSaveDetails}
          className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-4"
        >
          {(template.mode === 'counter' || template.mode === 'composite') && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="w-36">
                <label
                  htmlFor={`count-${template.id}`}
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Exact {template.unit} solved
                </label>
                <input
                  id={`count-${template.id}`}
                  type="number"
                  min={0}
                  max={500}
                  disabled={disabled}
                  value={countInput}
                  onChange={(e) => setCountInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm tabular-nums text-[var(--text-primary)]"
                />
              </div>
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  const parsed = Math.max(0, Number.parseInt(countInput, 10) || 0);
                  void onSetCount(parsed);
                }}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--color-primary)]"
              >
                Apply Count
              </button>
            </div>
          )}

          <div>
            <label
              htmlFor={`notes-${template.id}`}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Practice notes
            </label>
            <textarea
              id={`notes-${template.id}`}
              rows={2}
              disabled={disabled}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="What did you solve, build, or learn?"
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor={`url-${template.id}`}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Evidence link (optional HTTP/HTTPS URL)
            </label>
            <input
              id={`url-${template.id}`}
              type="url"
              disabled={disabled}
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://github.com/..."
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            {urlError && (
              <p className="mt-1 text-xs text-[var(--color-danger)]">{urlError}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {onEditFutureTarget && (
                <button
                  type="button"
                  onClick={onEditFutureTarget}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Edit future target
                </button>
              )}
              {!template.isCore && onArchiveOptional && (
                <button
                  type="button"
                  onClick={onArchiveOptional}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--color-danger)]/40 px-3 py-1.5 text-xs font-medium text-[var(--color-danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Archive optional task
                </button>
              )}
            </div>

            {onSaveMeta && (
              <button
                type="submit"
                disabled={disabled || savingMeta}
                className="min-h-[44px] rounded-xl bg-[var(--color-primary-solid)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)] disabled:opacity-40"
              >
                {savingMeta ? 'Saving…' : 'Save Details'}
              </button>
            )}
          </div>
        </form>
      )}
    </article>
  );
}
