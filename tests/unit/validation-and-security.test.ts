import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getCompanionState } from '@/lib/companion';
import {
  backupExportSchema,
  escapeCsvCell,
  isSafeHttpUrl,
} from '@/lib/validation';

describe('Security, CSV Escaping, Companion, and Migration RLS Checks', () => {
  it('validates safe HTTP(S) URLs and rejects script/data URLs', () => {
    expect(isSafeHttpUrl('https://github.com/user/repo')).toBe(true);
    expect(isSafeHttpUrl('http://localhost:3000')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeHttpUrl('not-a-url')).toBe(false);
  });

  it('neutralizes spreadsheet formula injection in CSV export cells', () => {
    expect(escapeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(escapeCsvCell('+1+1')).toBe("'+1+1");
    expect(escapeCsvCell('-2*3')).toBe("'-2*3");
    expect(escapeCsvCell('@SUM(1,2)')).toBe('"\'@SUM(1,2)"');
    expect(escapeCsvCell('@SUM')).toBe("'@SUM");
    expect(escapeCsvCell('\tmalicious')).toBe("'\tmalicious");
    expect(escapeCsvCell('normal text')).toBe('normal text');
  });

  it('rejects malformed backup JSON imports via Zod schema', () => {
    const bad = backupExportSchema.safeParse({
      schemaVersion: 2,
      exportedAt: 'now',
    });
    expect(bad.success).toBe(false);
  });

  it('returns deterministic Voyager companion states including missed-day encouragement', () => {
    expect(getCompanionState(0, false).mood).toBe('sleepy');
    expect(getCompanionState(0, true).mood).toBe('encouraging');
    expect(getCompanionState(15, false).mood).toBe('curious');
    expect(getCompanionState(55, false).mood).toBe('happy');
    expect(getCompanionState(88, false).mood).toBe('excited');
    expect(getCompanionState(100, false).mood).toBe('celebrating');
  });

  it('verifies SQL migration enforces RLS, owner isolation, and atomic idempotency', () => {
    const sqlPath = path.join(
      process.cwd(),
      'supabase/migrations/0001_initial_schema.sql'
    );
    const sql = fs.readFileSync(sqlPath, 'utf8');

    const expectedTables = [
      'profiles',
      'task_templates',
      'daily_logs',
      'focus_sessions',
      'projects',
      'project_milestones',
      'project_activity',
      'communication_logs',
      'resource_bookmarks',
      'sync_mutations',
    ];

    for (const tbl of expectedTables) {
      expect(sql).toContain(
        `ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY`
      );
    }

    expect(sql).not.toContain('auth.role()');
    expect(sql).toContain('TO authenticated');
    expect(sql).toContain('(SELECT auth.uid()) = owner_id');
    expect(sql).toContain('SECURITY INVOKER');
    expect(sql).toContain('apply_sync_mutation');
    expect(sql).toContain('sync_mutations');
  });
});
