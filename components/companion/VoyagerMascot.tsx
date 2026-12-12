'use client';

import React from 'react';
import { getCompanionState } from '@/lib/companion';

interface VoyagerMascotProps {
  score: number;
  missedYesterday: boolean;
  reduceMotion?: boolean;
  compact?: boolean;
}

export function VoyagerMascot({
  score,
  missedYesterday,
  reduceMotion = false,
  compact = false,
}: VoyagerMascotProps) {
  const state = getCompanionState(score, missedYesterday);

  const renderEyes = () => {
    switch (state.mood) {
      case 'sleepy':
        return (
          <g stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" fill="none">
            <path d="M35 50 Q42 54 49 50" />
            <path d="M67 50 Q74 54 81 50" />
          </g>
        );
      case 'encouraging':
        return (
          <g>
            <circle cx="42" cy="49" r="5" fill="#FBBF24" />
            <circle cx="74" cy="49" r="5" fill="#FBBF24" />
            <path
              d="M48 63 Q58 59 68 63"
              stroke="#94A3B8"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      case 'curious':
        return (
          <g>
            <circle cx="42" cy="48" r="5.5" fill="#3B82F6" />
            <circle cx="74" cy="48" r="4" fill="#3B82F6" />
            <circle cx="43.5" cy="46.5" r="1.6" fill="#F1F5F9" />
            <circle cx="75" cy="47" r="1.2" fill="#F1F5F9" />
          </g>
        );
      case 'happy':
        return (
          <g>
            <path
              d="M36 51 Q42 44 48 51"
              stroke="#34D399"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M68 51 Q74 44 80 51"
              stroke="#34D399"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M49 61 Q58 67 67 61"
              stroke="#34D399"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      case 'excited':
        return (
          <g>
            <circle cx="42" cy="48" r="6" fill="#34D399" />
            <circle cx="74" cy="48" r="6" fill="#34D399" />
            <circle cx="44" cy="46" r="2" fill="#FFFFFF" />
            <circle cx="76" cy="46" r="2" fill="#FFFFFF" />
            <path
              d="M47 61 Q58 69 69 61"
              stroke="#34D399"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      case 'celebrating':
        return (
          <g>
            <path
              d="M36 50 L42 44 L48 50"
              stroke="#34D399"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M68 50 L74 44 L80 50"
              stroke="#34D399"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M45 60 Q58 72 71 60 Z"
              fill="#34D399"
            />
          </g>
        );
    }
  };

  return (
    <div
      className={`flex items-center gap-3.5 ${compact ? '' : 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4'}`}
      role="region"
      aria-label={`Voyager companion: ${state.expressionLabel}`}
    >
      <div
        className={`shrink-0 ${!reduceMotion && state.mood !== 'sleepy' ? 'voyage-companion-float' : ''}`}
      >
        <svg
          width={compact ? 56 : 72}
          height={compact ? 56 : 72}
          viewBox="0 0 116 116"
          fill="none"
          aria-hidden="true"
        >
          {/* Antenna */}
          <line
            x1="58"
            y1="10"
            x2="58"
            y2="24"
            stroke="#3B82F6"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle
            cx="58"
            cy="10"
            r="5.5"
            fill={state.mood === 'celebrating' ? '#34D399' : '#3B82F6'}
          />
          {/* Ear pods */}
          <rect x="10" y="42" width="10" height="24" rx="5" fill="#1D4ED8" />
          <rect x="96" y="42" width="10" height="24" rx="5" fill="#1D4ED8" />
          {/* Head shell */}
          <rect
            x="18"
            y="24"
            width="80"
            height="62"
            rx="22"
            fill="#1D4ED8"
            stroke="#3B82F6"
            strokeWidth="3"
          />
          {/* Visor */}
          <rect x="27" y="34" width="62" height="38" rx="12" fill="#080D17" />
          {renderEyes()}
          {/* Body base */}
          <rect x="36" y="90" width="44" height="14" rx="7" fill="#152033" stroke="#3B82F6" strokeWidth="2.5" />
          <circle cx="58" cy="97" r="3.5" fill={state.mood === 'celebrating' ? '#34D399' : '#3B82F6'} />
        </svg>
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">
            Voyager
          </span>
          <span className="text-xs text-[var(--text-secondary)]">
            • {state.expressionLabel}
          </span>
        </div>
        <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
          {state.message}
        </p>
      </div>
    </div>
  );
}
