'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Mic, Pause, Play, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useVoyage } from '@/components/providers/VoyageProvider';
import { getWeekdayMondayFirst } from '@/lib/dates';
import { isSafeHttpUrl } from '@/lib/validation';
import type { SelfAssessment } from '@/lib/types';

const DAILY_COMMUNICATION_TOPICS = [
  {
    day: 'Monday',
    theme: 'Technical Concept',
    prompt:
      'Explain one CS or math concept (e.g., hash collisions, binary search invariants, or conditional probability) clearly to a peer.',
    outline: [
      '1. Definition in one plain sentence',
      '2. Concrete example with small numbers',
      '3. Common pitfall or real engineering use case',
    ],
  },
  {
    day: 'Tuesday',
    theme: 'Opinion & Trade-off',
    prompt:
      'Take a reasoned position on a software or learning trade-off (e.g., static types vs rapid prototyping).',
    outline: [
      '1. Clear stance upfront',
      '2. Two supporting reasons with evidence',
      '3. Acknowledge the strongest counter-argument',
    ],
  },
  {
    day: 'Wednesday',
    theme: 'Real Problem',
    prompt:
      'Describe a bug, bottleneck, or tricky problem you solved recently and how you diagnosed it.',
    outline: [
      '1. Symptom and initial assumption',
      '2. How you isolated the root cause',
      '3. Fix and lesson applied going forward',
    ],
  },
  {
    day: 'Thursday',
    theme: 'Impromptu Response',
    prompt:
      'Speak spontaneously for 90 seconds on: "What engineering habit creates the highest long-term leverage?"',
    outline: [
      '1. Opening hook (10 seconds)',
      '2. Core insight + short story (60 seconds)',
      '3. Memorable closing line (20 seconds)',
    ],
  },
  {
    day: 'Friday',
    theme: 'Project Pitch',
    prompt:
      'Pitch a project you are building: who it serves, what problem it removes, and what works right now.',
    outline: [
      '1. Target user & pain point',
      '2. Live capability / architecture highlight',
      '3. Next concrete milestone',
    ],
  },
  {
    day: 'Saturday',
    theme: 'Storytelling',
    prompt:
      'Share a short story about a failure, surprise, or breakthrough in your learning journey.',
    outline: [
      '1. Set the scene briefly',
      '2. Turning point or challenge',
      '3. Takeaway for listeners',
    ],
  },
  {
    day: 'Sunday',
    theme: 'Learning Recap',
    prompt:
      'Summarize the three most valuable skills or insights you practiced across this week.',
    outline: [
      '1. Top win of the week',
      '2. Hardest topic and progress made',
      '3. Focus intention for Monday',
    ],
  },
];

export default function CommunicationLabPage() {
  const {
    ready,
    workspace,
    todayLocalDate,
    toggleRequirement,
    saveCommunicationEntry,
  } = useVoyage();

  const weekdayIdx = getWeekdayMondayFirst(todayLocalDate);
  const scheduledPrompt = DAILY_COMMUNICATION_TOPICS[weekdayIdx];

  const existingCommLog = useMemo(
    () =>
      workspace?.communicationLogs.find(
        (c) => c.localDate === todayLocalDate
      ) ?? null,
    [workspace?.communicationLogs, todayLocalDate]
  );

  const commTemplate = useMemo(
    () =>
      workspace?.taskTemplates.find(
        (t) =>
          t.stableTaskKey === 'communication' &&
          t.active &&
          t.effectiveFrom <= todayLocalDate &&
          (t.effectiveTo === null || todayLocalDate < t.effectiveTo)
      ) ?? null,
    [workspace?.taskTemplates, todayLocalDate]
  );

  const commDailyLog = useMemo(
    () =>
      workspace?.dailyLogs.find(
        (l) =>
          l.localDate === todayLocalDate && l.taskKey === 'communication'
      ) ?? null,
    [workspace?.dailyLogs, todayLocalDate]
  );

  const [topicDraft, setTopicDraft] = useState<string | null>(null);
  const [videoUrlDraft, setVideoUrlDraft] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const [ratingsDraft, setRatingsDraft] = useState<SelfAssessment | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  // Optional 1-3 minute speaking practice timer
  const [durationSec, setDurationSec] = useState(120);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);

  const topic =
    topicDraft ??
    existingCommLog?.topic ??
    `${scheduledPrompt.day} — ${scheduledPrompt.theme}`;
  const videoUrl = videoUrlDraft ?? existingCommLog?.videoUrl ?? '';
  const notes = notesDraft ?? existingCommLog?.notes ?? '';
  const ratings: SelfAssessment = ratingsDraft ??
    existingCommLog?.selfAssessment ?? {
      clarity: 3,
      confidence: 3,
      fluency: 3,
      structure: 3,
    };

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  if (!ready || !workspace) {
    return (
      <AppShell title="Communication Lab">
        <div className="h-48 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </AppShell>
    );
  }

  const recorded = Boolean(commDailyLog?.requirementState?.recorded);
  const posted = Boolean(commDailyLog?.requirementState?.posted);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (videoUrl.trim() && !isSafeHttpUrl(videoUrl)) {
      setUrlError('Video URL must start with http:// or https://');
      return;
    }
    setUrlError(null);
    await saveCommunicationEntry({
      localDate: todayLocalDate,
      topic,
      videoUrl: videoUrl.trim() || null,
      selfAssessment: ratings,
      notes,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <AppShell
      title="Communication Lab"
      subtitle="Daily speaking prompt, 1–3 minute practice timer, self-ratings, and video log"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* Today's Prompt & Outline */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <Mic className="h-5 w-5 text-[var(--color-primary)]" />
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                {scheduledPrompt.day} Rotation: {scheduledPrompt.theme}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
              {scheduledPrompt.prompt}
            </p>
            <ul className="mt-3 space-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
              {scheduledPrompt.outline.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>

            {/* Linked daily_logs toggles (single source of truth) */}
            {commTemplate && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
                <span className="text-xs text-[var(--text-secondary)]">
                  Daily checklist status (requires both):
                </span>
                {commTemplate.requirementSchema.map((req) => {
                  const checked =
                    req.id === 'recorded' ? recorded : posted;
                  return (
                    <button
                      key={req.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() =>
                        void toggleRequirement(
                          todayLocalDate,
                          commTemplate,
                          req.id
                        )
                      }
                      className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3 text-xs font-medium ${
                        checked
                          ? 'border-[var(--color-success)] bg-[var(--color-success)]/15 text-[var(--color-success)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {req.label}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Reflection, Video URL, Self-Ratings */}
          <form
            onSubmit={handleSave}
            className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <h2 className="text-sm font-semibold">
              Video Link &amp; Self-Assessment (Manual Posting Only)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Record externally on your phone/computer and paste the private or
              unlisted video link if desired. ATKR Voyage never requests camera
              access or posts automatically.
            </p>

            <div>
              <label htmlFor="comm-topic" className="block text-xs font-medium">
                Topic spoken on
              </label>
              <input
                id="comm-topic"
                required
                value={topic}
                onChange={(e) => setTopicDraft(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="comm-url" className="block text-xs font-medium">
                Video URL (optional HTTP/HTTPS link)
              </label>
              <input
                id="comm-url"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrlDraft(e.target.value)}
                placeholder="https://youtu.be/..."
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
              {urlError && (
                <p className="mt-1 text-xs text-[var(--color-danger)]">
                  {urlError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                ['clarity', 'confidence', 'fluency', 'structure'] as const
              ).map((metric) => (
                <div key={metric}>
                  <label
                    htmlFor={`rating-${metric}`}
                    className="block text-xs font-medium capitalize"
                  >
                    {metric} ({ratings[metric]}/5)
                  </label>
                  <input
                    id={`rating-${metric}`}
                    type="range"
                    min={1}
                    max={5}
                    value={ratings[metric]}
                    onChange={(e) =>
                      setRatingsDraft({
                        ...ratings,
                        [metric]: Number(e.target.value),
                      })
                    }
                    className="mt-2 w-full accent-[var(--color-primary)]"
                  />
                </div>
              ))}
            </div>

            <div>
              <label htmlFor="comm-notes" className="block text-xs font-medium">
                Reflection notes
              </label>
              <textarea
                id="comm-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="What sounded clear? Where did you hesitate?"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[var(--color-primary-solid)] px-5 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
              >
                Save Practice Log
              </button>
              {savedNotice && (
                <span className="text-xs font-medium text-[var(--color-success)]">
                  Saved!
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Optional 1-3 Minute Timer */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 h-fit">
          <h2 className="text-sm font-semibold">Speaking Practice Timer</h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Optional 1–3 minute rehearsal timer.
          </p>

          <div className="mt-4 flex gap-1.5">
            {[60, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={timerRunning}
                onClick={() => {
                  setDurationSec(sec);
                  setSecondsLeft(sec);
                }}
                className={`min-h-[38px] flex-1 rounded-xl text-xs font-medium ${
                  durationSec === sec
                    ? 'bg-[var(--color-primary-solid)] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {sec / 60} min
              </button>
            ))}
          </div>

          <p className="my-6 text-center text-5xl font-bold tabular-nums">
            {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
            {String(secondsLeft % 60).padStart(2, '0')}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary-solid)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
            >
              {timerRunning ? (
                <>
                  <Pause className="h-4 w-4" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> Start
                </>
              )}
            </button>
            <button
              type="button"
              aria-label="Reset speaking timer"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(durationSec);
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
