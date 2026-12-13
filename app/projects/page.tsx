'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Plus,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useVoyage } from '@/components/providers/VoyageProvider';
import { isSafeHttpUrl } from '@/lib/validation';
import type { Project, ProjectStatus } from '@/lib/types';

export default function ProjectsPage() {
  const {
    ready,
    workspace,
    todayLocalDate,
    saveProject,
    saveMilestone,
    logProjectWork,
  } = useVoyage();

  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [targetUsers, setTargetUsers] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [repoUrl, setRepoUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);

  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>(
    {}
  );
  const [activityNotes, setActivityNotes] = useState<Record<string, string>>({});
  const [activityUrls, setActivityUrls] = useState<Record<string, string>>({});
  const [alsoMarkDev, setAlsoMarkDev] = useState<Record<string, boolean>>({});
  const [activityErr, setActivityErr] = useState<Record<string, string | null>>(
    {}
  );

  if (!ready || !workspace) {
    return (
      <AppShell title="Project Lab">
        <div className="h-48 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </AppShell>
    );
  }

  const projects = workspace.projects.filter((p) => !p.archivedAt);

  const openEdit = (p: Project) => {
    setEditingId(p.id);
    setTitle(p.title);
    setProblemStatement(p.problemStatement);
    setTargetUsers(p.targetUsers);
    setDescription(p.description);
    setStatus(p.status);
    setRepoUrl(p.repositoryUrl ?? '');
    setDemoUrl(p.demoUrl ?? '');
    setFormErr(null);
    setShowCreate(true);
  };

  const openNew = () => {
    setEditingId(undefined);
    setTitle('');
    setProblemStatement('');
    setTargetUsers('');
    setDescription('');
    setStatus('active');
    setRepoUrl('');
    setDemoUrl('');
    setFormErr(null);
    setShowCreate(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (repoUrl.trim() && !isSafeHttpUrl(repoUrl)) {
      setFormErr('Repository URL must start with http:// or https://');
      return;
    }
    if (demoUrl.trim() && !isSafeHttpUrl(demoUrl)) {
      setFormErr('Live demo URL must start with http:// or https://');
      return;
    }
    setFormErr(null);
    await saveProject({
      id: editingId,
      title,
      problemStatement,
      targetUsers,
      description,
      status,
      repositoryUrl: repoUrl.trim() || null,
      demoUrl: demoUrl.trim() || null,
      archivedAt: null,
    });
    setShowCreate(false);
  };

  return (
    <AppShell
      title="Project Lab"
      subtitle="Build software for real users, track milestones, and log daily engineering progress"
      actions={
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--color-primary-solid)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Project
        </button>
      }
    >
      {projects.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <FolderGit2 className="mx-auto h-8 w-8 text-[var(--color-primary)]" />
          <h2 className="mt-3 text-base font-semibold">No projects yet</h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Create a user-facing project, attach your GitHub/live links, and
            log daily contributions toward Software Development.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="mt-4 min-h-[44px] rounded-xl bg-[var(--color-primary-solid)] px-5 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
          >
            Create First Project
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {projects.map((project) => {
            const milestones = workspace.projectMilestones.filter(
              (m) => m.projectId === project.id
            );
            const activities = workspace.projectActivity
              .filter((a) => a.projectId === project.id)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

            return (
              <article
                key={project.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                        {project.title}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          project.status === 'completed'
                            ? 'bg-[var(--color-success)]/15 text-[var(--color-success)]'
                            : project.status === 'active'
                              ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)]'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>
                    {project.problemStatement && (
                      <p className="mt-1 text-sm text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">
                          Problem:
                        </strong>{' '}
                        {project.problemStatement}
                      </p>
                    )}
                    {project.targetUsers && (
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Target users: {project.targetUsers}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {project.repositoryUrl &&
                      isSafeHttpUrl(project.repositoryUrl) && (
                        <a
                          href={project.repositoryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium"
                        >
                          Repo <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    {project.demoUrl && isSafeHttpUrl(project.demoUrl) && (
                      <a
                        href={project.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium"
                      >
                        Demo <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(project)}
                      className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-medium"
                    >
                      Edit
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid gap-5 lg:grid-cols-2">
                  {/* Milestones */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      Milestones
                    </h3>
                    <ul className="mt-2 space-y-2">
                      {milestones.map((m) => (
                        <li key={m.id}>
                          <button
                            type="button"
                            onClick={() =>
                              void saveMilestone({
                                id: m.id,
                                projectId: project.id,
                                title: m.title,
                                status:
                                  m.status === 'completed'
                                    ? 'pending'
                                    : 'completed',
                              })
                            }
                            className="flex min-h-[40px] w-full items-center gap-2 rounded-lg bg-[var(--bg-surface)] px-3 py-2 text-left text-xs"
                          >
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${
                                m.status === 'completed'
                                  ? 'text-[var(--color-success)]'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            />
                            <span
                              className={
                                m.status === 'completed'
                                  ? 'line-through text-[var(--text-secondary)]'
                                  : 'text-[var(--text-primary)]'
                              }
                            >
                              {m.title}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const val = (milestoneInputs[project.id] ?? '').trim();
                        if (!val) return;
                        await saveMilestone({
                          projectId: project.id,
                          title: val,
                          status: 'pending',
                        });
                        setMilestoneInputs((prev) => ({
                          ...prev,
                          [project.id]: '',
                        }));
                      }}
                      className="mt-3 flex gap-2"
                    >
                      <input
                        value={milestoneInputs[project.id] ?? ''}
                        onChange={(e) =>
                          setMilestoneInputs((prev) => ({
                            ...prev,
                            [project.id]: e.target.value,
                          }))
                        }
                        placeholder="Add milestone…"
                        aria-label={`New milestone for ${project.title}`}
                        className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="min-h-[40px] rounded-xl bg-[var(--color-primary-solid)] px-3 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                      >
                        Add
                      </button>
                    </form>
                  </div>

                  {/* Daily Contribution Log */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      Log Daily Contribution
                    </h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const note = (activityNotes[project.id] ?? '').trim();
                        const url = (activityUrls[project.id] ?? '').trim();
                        if (!note) return;
                        if (url && !isSafeHttpUrl(url)) {
                          setActivityErr((prev) => ({
                            ...prev,
                            [project.id]: 'URL must start with http:// or https://',
                          }));
                          return;
                        }
                        setActivityErr((prev) => ({ ...prev, [project.id]: null }));
                        await logProjectWork({
                          projectId: project.id,
                          milestoneId: null,
                          localDate: todayLocalDate,
                          notes: note,
                          evidenceUrl: url || null,
                          alsoCompleteDevTask: alsoMarkDev[project.id] ?? true,
                        });
                        setActivityNotes((prev) => ({
                          ...prev,
                          [project.id]: '',
                        }));
                        setActivityUrls((prev) => ({
                          ...prev,
                          [project.id]: '',
                        }));
                      }}
                      className="mt-2 space-y-2"
                    >
                      <input
                        required
                        value={activityNotes[project.id] ?? ''}
                        onChange={(e) =>
                          setActivityNotes((prev) => ({
                            ...prev,
                            [project.id]: e.target.value,
                          }))
                        }
                        placeholder="What user-facing progress did you ship today?"
                        aria-label={`Contribution note for ${project.title}`}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                      />
                      <input
                        type="url"
                        value={activityUrls[project.id] ?? ''}
                        onChange={(e) =>
                          setActivityUrls((prev) => ({
                            ...prev,
                            [project.id]: e.target.value,
                          }))
                        }
                        placeholder="Commit / PR / Preview URL (optional https://...)"
                        aria-label={`Evidence URL for ${project.title}`}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                      />
                      {activityErr[project.id] && (
                        <p className="text-xs text-[var(--color-danger)]">
                          {activityErr[project.id]}
                        </p>
                      )}
                      <label className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
                        <input
                          type="checkbox"
                          checked={alsoMarkDev[project.id] ?? true}
                          onChange={(e) =>
                            setAlsoMarkDev((prev) => ({
                              ...prev,
                              [project.id]: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-[var(--color-primary)]"
                        />
                        Mark today&apos;s Software Development milestone complete
                      </label>
                      <button
                        type="submit"
                        className="min-h-[40px] rounded-xl bg-[var(--color-primary-solid)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                      >
                        Log Contribution
                      </button>
                    </form>

                    {activities.length > 0 && (
                      <ul className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                        {activities.slice(0, 4).map((a) => (
                          <li
                            key={a.id}
                            className="text-xs text-[var(--text-secondary)]"
                          >
                            <span className="font-medium text-[var(--text-primary)] tabular-nums">
                              {a.localDate}:
                            </span>{' '}
                            {a.notes}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <form
            onSubmit={handleSaveProject}
            className="w-full max-w-lg space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 id="project-modal-title" className="text-base font-semibold">
                {editingId ? 'Edit Project' : 'New Project'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Close"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label htmlFor="proj-title" className="block text-xs font-medium">
                Project title
              </label>
              <input
                id="proj-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="proj-prob" className="block text-xs font-medium">
                Problem statement
              </label>
              <textarea
                id="proj-prob"
                rows={2}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="proj-users" className="block text-xs font-medium">
                  Target users
                </label>
                <input
                  id="proj-users"
                  value={targetUsers}
                  onChange={(e) => setTargetUsers(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="proj-status" className="block text-xs font-medium">
                  Status
                </label>
                <select
                  id="proj-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                >
                  <option value="planned">Planned</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="proj-repo" className="block text-xs font-medium">
                Repository URL (optional)
              </label>
              <input
                id="proj-repo"
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="proj-demo" className="block text-xs font-medium">
                Live Demo URL (optional)
              </label>
              <input
                id="proj-demo"
                type="url"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="proj-desc" className="block text-xs font-medium">
                Notes / Architecture
              </label>
              <textarea
                id="proj-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            {formErr && (
              <p className="text-xs text-[var(--color-danger)]">{formErr}</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[var(--color-primary-solid)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
              >
                Save Project
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
