-- Creator lifecycle reads must be owner-scoped and unavailable to anon.
BEGIN;
DO $$
DECLARE
  v_policy record;
BEGIN
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.content'::regclass) THEN
    RAISE EXCEPTION 'content_rls_must_remain_enabled';
  END IF;

  SELECT roles, qual INTO v_policy
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'content'
    AND policyname = 'Approved creators can view their own content lifecycle';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'creator_owned_content_select_policy_missing';
  END IF;

  IF NOT ('authenticated' = ANY(v_policy.roles))
     OR 'anon' = ANY(v_policy.roles)
     OR 'public' = ANY(v_policy.roles) THEN
    RAISE EXCEPTION 'creator_owned_content_policy_role_scope_invalid';
  END IF;

  IF position('creator_id' in coalesce(v_policy.qual,'')) = 0
     OR position('auth.uid' in coalesce(v_policy.qual,'')) = 0
     OR position('is_approved_creator' in coalesce(v_policy.qual,'')) = 0 THEN
    RAISE EXCEPTION 'creator_owned_content_policy_missing_owner_or_approval_guard';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'content'
      AND policyname = 'Anyone can view published content'
      AND qual LIKE '%published%'
      AND ('anon' = ANY(roles) OR 'public' = ANY(roles))
  ) THEN
    RAISE EXCEPTION 'published_public_catalogue_policy_was_not_preserved';
  END IF;
END
$$;
ROLLBACK;
