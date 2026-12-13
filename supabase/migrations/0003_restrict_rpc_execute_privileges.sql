-- Non-destructive defense-in-depth migration:
-- Restrict EXECUTE privileges on sync/deletion RPCs strictly to authenticated users
-- instead of inheriting PostgreSQL default EXECUTE for PUBLIC / anon.

REVOKE EXECUTE ON FUNCTION public.apply_sync_mutation(uuid, text, text, text, integer, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_sync_mutation(uuid, text, text, text, integer, jsonb) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.delete_my_cloud_data() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_cloud_data() TO authenticated;
