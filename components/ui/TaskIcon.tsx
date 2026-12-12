'use client';

import React from 'react';
import {
  BookOpen,
  Calculator,
  ChartNoAxesCombined,
  Code2,
  Cpu,
  Languages,
  Mic,
  Percent,
  Sparkles,
  Terminal,
} from 'lucide-react';

export function TaskIcon({
  name,
  className = 'h-4 w-4',
}: {
  name: string;
  className?: string;
}) {
  switch (name) {
    case 'code-2':
      return <Code2 className={className} aria-hidden="true" />;
    case 'calculator':
      return <Calculator className={className} aria-hidden="true" />;
    case 'mic':
      return <Mic className={className} aria-hidden="true" />;
    case 'cpu':
      return <Cpu className={className} aria-hidden="true" />;
    case 'terminal':
      return <Terminal className={className} aria-hidden="true" />;
    case 'book-open':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'percent':
      return <Percent className={className} aria-hidden="true" />;
    case 'languages':
      return <Languages className={className} aria-hidden="true" />;
    case 'chart-no-axes-combined':
      return <ChartNoAxesCombined className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}
