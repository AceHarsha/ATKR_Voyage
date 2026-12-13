import type {
  ResourceCategory,
  TaskCategory,
  TaskMode,
  TaskRequirement,
  TaskTemplate,
} from '@/lib/types';

export interface DefaultTaskDefinition {
  id: string;
  title: string;
  instruction: string;
  mode: TaskMode;
  target: number;
  unit: string;
  requirements: TaskRequirement[];
  minutes: number;
  icon: string;
  resourceCategory: ResourceCategory;
  countsTowardProblems: boolean;
  group: 'Engineering Skills' | 'Communication' | 'Development' | 'General Aptitude';
}

export const DEFAULT_TASKS: DefaultTaskDefinition[] = [
  {
    id: 'programming',
    title: 'Programming Ability',
    instruction: 'Develop at least 2 programs',
    mode: 'counter',
    target: 2,
    unit: 'programs',
    requirements: [],
    minutes: 30,
    icon: 'code-2',
    resourceCategory: 'programming',
    countsTowardProblems: true,
    group: 'Engineering Skills',
  },
  {
    id: 'mathematics',
    title: 'Mathematical Ability',
    instruction: 'Solve at least 2 mathematical problems',
    mode: 'counter',
    target: 2,
    unit: 'problems',
    requirements: [],
    minutes: 20,
    icon: 'calculator',
    resourceCategory: 'mathematics',
    countsTowardProblems: true,
    group: 'Engineering Skills',
  },
  {
    id: 'communication',
    title: 'Communication Skills',
    instruction: 'Record yourself and post a video',
    mode: 'checklist',
    target: 1,
    unit: 'video',
    requirements: [
      { id: 'recorded', label: 'Video recorded' },
      { id: 'posted', label: 'Video posted' },
    ],
    minutes: 15,
    icon: 'mic',
    resourceCategory: 'communication',
    countsTowardProblems: false,
    group: 'Communication',
  },
  {
    id: 'computation',
    title: 'Computation Structures',
    instruction: 'Solve at least 2 problems and explore real systems',
    mode: 'composite',
    target: 2,
    unit: 'problems',
    requirements: [{ id: 'system_explored', label: 'Real system explored' }],
    minutes: 30,
    icon: 'cpu',
    resourceCategory: 'computation',
    countsTowardProblems: true,
    group: 'Engineering Skills',
  },
  {
    id: 'development',
    title: 'Software Development',
    instruction: 'Build projects for users',
    mode: 'checklist',
    target: 1,
    unit: 'milestone',
    requirements: [
      { id: 'milestone_completed', label: 'Meaningful project milestone completed' },
    ],
    minutes: 45,
    icon: 'terminal',
    resourceCategory: 'development',
    countsTowardProblems: false,
    group: 'Development',
  },
  {
    id: 'fcc',
    title: 'FCC - freeCodeCamp',
    instruction: 'Complete a planned lesson or exercise',
    mode: 'counter',
    target: 1,
    unit: 'lesson',
    requirements: [],
    minutes: 20,
    icon: 'book-open',
    resourceCategory: 'fcc',
    countsTowardProblems: false,
    group: 'Development',
  },
  {
    id: 'quant',
    title: 'Quantitative Aptitude',
    instruction: 'Solve 4 questions',
    mode: 'counter',
    target: 4,
    unit: 'questions',
    requirements: [],
    minutes: 15,
    icon: 'percent',
    resourceCategory: 'quant',
    countsTowardProblems: true,
    group: 'General Aptitude',
  },
  {
    id: 'varc',
    title: 'VARC',
    instruction: 'Solve 3 Verbal Ability and Reading Comprehension questions',
    mode: 'counter',
    target: 3,
    unit: 'questions',
    requirements: [],
    minutes: 10,
    icon: 'languages',
    resourceCategory: 'varc',
    countsTowardProblems: true,
    group: 'General Aptitude',
  },
  {
    id: 'lrdi',
    title: 'LRDI',
    instruction: 'Solve 3 Logical Reasoning and Data Interpretation questions',
    mode: 'counter',
    target: 3,
    unit: 'questions',
    requirements: [],
    minutes: 10,
    icon: 'chart-no-axes-combined',
    resourceCategory: 'lrdi',
    countsTowardProblems: true,
    group: 'General Aptitude',
  },
];

export const TASK_GROUPS = [
  {
    name: 'Engineering Skills' as const,
    tasks: ['programming', 'mathematics', 'computation'],
    note: null,
  },
  {
    name: 'Communication' as const,
    tasks: ['communication'],
    note: null,
  },
  {
    name: 'Development' as const,
    tasks: ['development', 'fcc'],
    note: 'Suggested time defaults are configurable.',
  },
  {
    name: 'General Aptitude' as const,
    tasks: ['quant', 'varc', 'lrdi'],
    note: 'Combined 10 questions/day (4 Quant + 3 VARC + 3 LRDI)',
  },
];

export const CORE_PROBLEM_TASK_KEYS = new Set([
  'programming',
  'mathematics',
  'computation',
  'quant',
  'varc',
  'lrdi',
]);

export const DEFAULT_PROBLEM_TARGET = 16;
export const DEFAULT_TIME_BUDGET_MINUTES = 195;
export const PROJECTION_30_DAY_PROBLEMS = DEFAULT_PROBLEM_TARGET * 30; // 480
export const PROJECTION_365_DAY_PROBLEMS = DEFAULT_PROBLEM_TARGET * 365; // 5840

export function deterministicUuid(seed: string): string {
  const fnv = (str: string, init: number) => {
    let h = init >>> 0;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  };
  const p1 = fnv(`${seed}:1`, 2166136261);
  const p2 = fnv(`${seed}:2`, 2654435761);
  const p3 = fnv(`${seed}:3`, 3242174899);
  const p4 = fnv(`${seed}:4`, 3735928559);
  const hex = `${p1}${p2}${p3}${p4}`;
  // Format as valid RFC 4122 v4 UUID: 8-4-4-4-12
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}

export function createSeedTaskTemplates(
  ownerId: string,
  effectiveFrom: string,
  nowIso: string = new Date().toISOString()
): TaskTemplate[] {
  return DEFAULT_TASKS.map((task, idx) => ({
    id: deterministicUuid(`${ownerId}:tpl:${task.id}:v1`),
    ownerId,
    stableTaskKey: task.id,
    category: task.id as TaskCategory,
    title: task.title,
    instruction: task.instruction,
    mode: task.mode,
    targetCount: task.target,
    unit: task.unit,
    requirementSchema: task.requirements,
    isCore: true,
    active: true,
    effectiveFrom,
    effectiveTo: null,
    plannedMinutes: task.minutes,
    resourceCategory: task.resourceCategory,
    icon: task.icon,
    sortOrder: idx,
    revision: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}
