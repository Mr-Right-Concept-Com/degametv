-- P0: allow approved creators to read their own non-public content rows.
-- Public/anonymous catalogue access remains published-only. Existing write,
-- admin, and tenant policies are intentionally unchanged.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'content'
      AND policyname = 'Approved creators can view their own content lifecycle'
  ) THEN
    CREATE POLICY "Approved creators can view their own content lifecycle"
      ON public.content
      FOR SELECT
      TO authenticated
      USING (
        creator_id = (SELECT auth.uid())
        AND public.is_approved_creator((SELECT auth.uid()))
      );
  END IF;
END
$$;
