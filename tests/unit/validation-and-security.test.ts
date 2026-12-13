import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, afterEach } from 'vitest';
import { getCompanionState } from '@/lib/companion';
import {
  getSiteUrl,
  getSupabaseConfig,
  getSupabaseConfigIssue,
} from '@/lib/supabase/config';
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

  it('rejects malformed backup JSON imports and unsafe URLs via Zod schema', () => {
    const bad = backupExportSchema.safeParse({
      schemaVersion: 2,
      exportedAt: 'now',
    });
    expect(bad.success).toBe(false);

    const xssBookmark = backupExportSchema.safeParse({
      schemaVersion: 1,
      exportedAt: '2026-03-01T00:00:00Z',
      profile: {
        ownerId: 'guest-local',
        displayName: 'Test',
        timezone: 'Asia/Kolkata',
        theme: 'dark',
        trackingStartDate: '2026-03-01',
        preferences: {
          language: 'both',
          difficulty: 'beginner',
          reminderEnabled: false,
          reminderTime: '20:00',
          reduceMotion: false,
          focusWorkMinutes: 25,
          focusBreakMinutes: 5,
        },
        revision: 1,
        createdAt: '2026-03-01T00:00:00Z',
        updatedAt: '2026-03-01T00:00:00Z',
      },
      taskTemplates: [],
      dailyLogs: [],
      focusSessions: [],
      projects: [],
      projectMilestones: [],
      projectActivity: [],
      communicationLogs: [],
      resourceBookmarks: [
        {
          id: 'bm-1',
          ownerId: 'guest-local',
          seedResourceId: null,
          title: 'XSS Link',
          url: 'javascript:alert(1)',
          category: 'programming',
          level: 'beginner',
          favorite: false,
          notes: '',
          archivedAt: null,
          revision: 1,
          createdAt: '2026-03-01T00:00:00Z',
          updatedAt: '2026-03-01T00:00:00Z',
        },
      ],
    });
    expect(xssBookmark.success).toBe(false);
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

    const privSql = fs.readFileSync(
      path.join(
        process.cwd(),
        'supabase/migrations/0003_restrict_rpc_execute_privileges.sql'
      ),
      'utf8'
    );
    expect(privSql).toContain('REVOKE EXECUTE ON FUNCTION public.apply_sync_mutation');
    expect(privSql).toContain('REVOKE EXECUTE ON FUNCTION public.delete_my_cloud_data');
    expect(privSql).toContain('TO authenticated');
  });

  describe('Supabase config validation & secret-key protection', () => {
    const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const origKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const origSite = process.env.NEXT_PUBLIC_SITE_URL;

    afterEach(() => {
      if (origUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      else process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
      if (origKey === undefined)
        delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = origKey;
      if (origSite === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = origSite;
    });

    it('rejects secret keys and malformed URLs while preserving guest fallback', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'invalid-url';
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_123';
      expect(getSupabaseConfig().configured).toBe(false);
      expect(getSupabaseConfigIssue()).toContain('Invalid NEXT_PUBLIC_SUPABASE_URL');

      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_secret_forbidden';
      expect(getSupabaseConfig().configured).toBe(false);
      expect(getSupabaseConfigIssue()).toContain('Unsafe key');

      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ok';
      expect(getSupabaseConfig().configured).toBe(true);
      expect(getSupabaseConfigIssue()).toBeNull();
    });

    it('validates canonical NEXT_PUBLIC_SITE_URL schemes and strips trailing slashes', () => {
      process.env.NEXT_PUBLIC_SITE_URL = 'atkr-voyage.vercel.app';
      expect(getSiteUrl('https://fallback.example')).toBe('https://fallback.example');

      process.env.NEXT_PUBLIC_SITE_URL = 'https://atkr-voyage.vercel.app/';
      expect(getSiteUrl()).toBe('https://atkr-voyage.vercel.app');
    });
  });
});
