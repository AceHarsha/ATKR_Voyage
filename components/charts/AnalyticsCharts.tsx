'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatShortLocalDate } from '@/lib/dates';

interface AnalyticsChartsProps {
  dailySeries: Array<{
    localDate: string;
    score: number;
    actualProblems: number;
    completedTasks: number;
    scheduledTasks: number;
    isToday: boolean;
  }>;
  problemsByCategory: Array<{
    taskKey: string;
    label: string;
    count: number;
  }>;
}

export function AnalyticsCharts({
  dailySeries,
  problemsByCategory,
}: AnalyticsChartsProps) {
  const lineData = dailySeries.map((d) => ({
    ...d,
    label: d.isToday ? 'Today' : formatShortLocalDate(d.localDate),
  }));

  const hasAnyProblems = problemsByCategory.some((c) => c.count > 0);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Completion Score Line Chart */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Daily Consistency Score (%)
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Strict core completion score per active day in selected period
        </p>

        {lineData.length === 0 ? (
          <div className="mt-6 flex h-56 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
            No scheduled days in this range yet.
          </div>
        ) : (
          <div className="mt-4 h-64 w-full" aria-label="Daily consistency score line chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={lineData}
                title="Daily consistency percentage over selected period"
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  name="Consistency %"
                  stroke="var(--color-primary)"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Actual Problems Solved by Category */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Actual Problems Solved by Category
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Includes overachievement across the 6 problem-solving categories
        </p>

        {!hasAnyProblems ? (
          <div className="mt-6 flex h-56 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
            0 problems logged in this period. Log problems on Daily Mission to see breakdown.
          </div>
        ) : (
          <div className="mt-4 h-64 w-full" aria-label="Problems solved by category bar chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={problemsByCategory}
                title="Actual problems solved by category"
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Problems Solved"
                  fill="var(--color-success)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
