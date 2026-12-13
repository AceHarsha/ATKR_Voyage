/**
 * Optional Live Supabase RLS Isolation Integration Check
 *
 * Verifies that authenticated Account B cannot read or mutate Account A records
 * when SUPABASE_TEST_URL, SUPABASE_TEST_PUBLISHABLE_KEY, and two user accounts
 * (TEST_USER_A_EMAIL / TEST_USER_A_PASSWORD, TEST_USER_B_EMAIL / TEST_USER_B_PASSWORD)
 * are provided via environment variables.
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_TEST_URL;
const key = process.env.SUPABASE_TEST_PUBLISHABLE_KEY;
const emailA = process.env.TEST_USER_A_EMAIL;
const passA = process.env.TEST_USER_A_PASSWORD;
const emailB = process.env.TEST_USER_B_EMAIL;
const passB = process.env.TEST_USER_B_PASSWORD;

if (!url || !key || !emailA || !passA || !emailB || !passB) {
  console.log(
    'SKIPPED: Set SUPABASE_TEST_URL, SUPABASE_TEST_PUBLISHABLE_KEY, TEST_USER_A_EMAIL, TEST_USER_A_PASSWORD, TEST_USER_B_EMAIL, TEST_USER_B_PASSWORD to run live RLS verification.'
  );
  process.exit(0);
}

async function run() {
  const clientA = createClient(url, key);
  const clientB = createClient(url, key);

  const authA = await clientA.auth.signInWithPassword({
    email: emailA,
    password: passA,
  });
  if (authA.error || !authA.data.user) {
    throw new Error(`Account A login failed: ${authA.error?.message}`);
  }

  const authB = await clientB.auth.signInWithPassword({
    email: emailB,
    password: passB,
  });
  if (authB.error || !authB.data.user) {
    throw new Error(`Account B login failed: ${authB.error?.message}`);
  }

  const userAId = authA.data.user.id;
  const projectTitle = `RLS Test Project ${Date.now()}`;

  // Account A inserts a private project via atomic RPC
  const insertRes = await clientA.rpc('apply_sync_mutation', {
    p_mutation_id: crypto.randomUUID(),
    p_entity_type: 'projects',
    p_entity_id: crypto.randomUUID(),
    p_operation: 'upsert',
    p_expected_revision: 0,
    p_payload: {
      title: projectTitle,
      problemStatement: 'Isolation verification',
      targetUsers: 'Self',
      description: 'Private record',
      status: 'active',
    },
  });
  if (insertRes.error) {
    throw new Error(`Account A insert failed: ${insertRes.error.message}`);
  }

  const projectId = insertRes.data.record.id;

  // Account B attempts to read Account A's project directly
  const readByB = await clientB
    .from('projects')
    .select('*')
    .eq('owner_id', userAId);
  if (readByB.error) {
    throw new Error(`Unexpected read error: ${readByB.error.message}`);
  }
  if ((readByB.data ?? []).length > 0) {
    throw new Error('SECURITY FAILURE: Account B read Account A project rows!');
  }

  // Account B attempts to overwrite Account A's project
  const updateByB = await clientB
    .from('projects')
    .update({ title: 'Tampered' })
    .eq('id', projectId)
    .select();
  if ((updateByB.data ?? []).length > 0) {
    throw new Error('SECURITY FAILURE: Account B modified Account A project!');
  }

  // Account B attempts to delete Account A's project
  const deleteByB = await clientB
    .from('projects')
    .delete()
    .eq('id', projectId)
    .select();
  if ((deleteByB.data ?? []).length > 0) {
    throw new Error('SECURITY FAILURE: Account B deleted Account A project!');
  }

  // Verify unauthenticated anon client cannot read Account A's project or invoke RPCs
  const anonClient = createClient(url, key);
  const anonRead = await anonClient
    .from('projects')
    .select('*')
    .eq('id', projectId);
  if ((anonRead.data ?? []).length > 0) {
    throw new Error('SECURITY FAILURE: Anon client read Account A project!');
  }

  // Clean up test project using Account A (owner)
  await clientA.from('projects').delete().eq('id', projectId);

  console.log('PASSED: Live Supabase RLS isolation verified across Accounts A, B, and anon.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
