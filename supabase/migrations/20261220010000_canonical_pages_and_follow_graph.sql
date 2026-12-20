-- DeGame canonical Page / Organization and Follow Graph
-- Status: MIGRATION-COMMITTED / AWAITING-APPLY-APPROVAL
-- Reconciled read-only against PostgreSQL 17.6 schema:
--   profiles.user_id -> auth.users.id
--   studio_accounts.user_id is the legacy Studio owner; studio_memberships and
--     studio_invitations are legacy team/invite records and are not rewritten.
--     Canonical pages optionally bind one existing studio_account_id; no legacy
--     membership role is copied because those role semantics are not equivalent.
--   content.creator_id -> auth.users.id
--   screenings.content_id -> content.id
--   public_content_catalog and public_screenings_catalog are security_invoker +
--     security_barrier views; their existing predicates and output columns are preserved.
--   No verified Page foreign key currently exists on content or screenings.
--
-- This migration deliberately creates a canonical Page identity without mutating
-- legacy Studio, profile, content, screening, payment, or ticket rows. Catalogue
-- association is a non-duplicating lateral lookup by Page owner_user_id.
--
-- Rollback (run only after reviewing dependent application use):
--   DROP VIEW IF EXISTS public.public_screenings_catalog;
--   DROP VIEW IF EXISTS public.public_content_catalog;
--   Recreate their prior definitions from the pre-migration schema snapshot.
--   DROP TRIGGER IF EXISTS page_members_protect_last_owner ON public.page_members;
--   DROP TRIGGER IF EXISTS pages_validate_studio_account_owner ON public.pages;
--   DROP FUNCTION IF EXISTS public.validate_page_studio_account_owner();
--   DROP FUNCTION IF EXISTS public.protect_page_owner_membership();
--   DROP FUNCTION IF EXISTS public.has_active_page_role(uuid,text[]);
--   DROP TABLE IF EXISTS public.follows;
--   DROP TABLE IF EXISTS public.page_members;
--   DROP TABLE IF EXISTS public.pages;
--   (Restore the original view definitions and grants from the same snapshot.)
--
-- PostgreSQL DDL is transactional. Supabase production apply is NOT authorized
-- by this commit; test on a disposable/staging database first.

BEGIN;

CREATE TABLE IF NOT EXISTS public.pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  handle text NOT NULL,
  display_name text NOT NULL,
  page_type text NOT NULL CHECK (page_type IN ('company','studio','event_organizer','church_ngo','school','other')),
  description text,
  logo_url text,
  cover_url text,
  verification text NOT NULL DEFAULT 'unverified'
    CHECK (verification IN ('verified','unverified','pending','suspended')),
  visibility text NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public','unlisted','private')),
  owner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  studio_account_id uuid UNIQUE REFERENCES public.studio_accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  CONSTRAINT pages_handle_nonempty CHECK (length(btrim(handle)) BETWEEN 1 AND 80),
  CONSTRAINT pages_display_name_nonempty CHECK (length(btrim(display_name)) BETWEEN 1 AND 160)
);

CREATE OR REPLACE FUNCTION public.validate_page_studio_account_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_studio_owner uuid;
BEGIN
  IF NEW.studio_account_id IS NOT NULL THEN
    SELECT sa.user_id INTO v_studio_owner
    FROM public.studio_accounts sa
    WHERE sa.id = NEW.studio_account_id;
    IF v_studio_owner IS NULL OR v_studio_owner <> NEW.owner_user_id THEN
      RAISE EXCEPTION 'page_studio_account_owner_mismatch' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.validate_page_studio_account_owner() FROM PUBLIC;
DROP TRIGGER IF EXISTS pages_validate_studio_account_owner ON public.pages;
CREATE TRIGGER pages_validate_studio_account_owner
BEFORE INSERT OR UPDATE OF studio_account_id, owner_user_id ON public.pages
FOR EACH ROW EXECUTE FUNCTION public.validate_page_studio_account_owner();

CREATE UNIQUE INDEX IF NOT EXISTS pages_handle_lower_uidx
  ON public.pages (lower(handle));
CREATE INDEX IF NOT EXISTS pages_owner_user_id_idx
  ON public.pages (owner_user_id) WHERE archived_at IS NULL;

CREATE TABLE IF NOT EXISTS public.page_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.pages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner','admin','editor','member')),
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT page_members_revocation_after_grant CHECK (revoked_at IS NULL OR revoked_at >= granted_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS page_members_one_active_membership_uidx
  ON public.page_members(page_id,user_id) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS page_members_user_active_idx
  ON public.page_members(user_id,page_id) WHERE revoked_at IS NULL;

-- A newly created Page always receives its initial owner membership atomically.
CREATE OR REPLACE FUNCTION public.add_page_owner_membership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  INSERT INTO public.page_members(page_id,user_id,role,granted_by)
  VALUES (NEW.id,NEW.owner_user_id,'owner',NEW.owner_user_id)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.add_page_owner_membership() FROM PUBLIC, anon, authenticated, service_role;
DROP TRIGGER IF EXISTS pages_add_initial_owner_membership ON public.pages;
CREATE TRIGGER pages_add_initial_owner_membership
AFTER INSERT ON public.pages
FOR EACH ROW EXECUTE FUNCTION public.add_page_owner_membership();

CREATE TABLE IF NOT EXISTS public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  creator_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  page_id uuid REFERENCES public.pages(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT follows_exactly_one_target CHECK (num_nonnulls(creator_user_id,page_id) = 1),
  CONSTRAINT follows_not_self CHECK (creator_user_id IS NULL OR follower_user_id <> creator_user_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS follows_creator_unique_uidx
  ON public.follows(follower_user_id,creator_user_id) WHERE creator_user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS follows_page_unique_uidx
  ON public.follows(follower_user_id,page_id) WHERE page_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS follows_creator_lookup_idx
  ON public.follows(creator_user_id) WHERE creator_user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS follows_page_lookup_idx
  ON public.follows(page_id) WHERE page_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.has_active_page_role(p_page_id uuid, p_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.page_members pm
    WHERE pm.page_id = p_page_id
      AND pm.user_id = (SELECT auth.uid())
      AND pm.revoked_at IS NULL
      AND pm.role = ANY (p_roles)
  );
$function$;
REVOKE ALL ON FUNCTION public.has_active_page_role(uuid,text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_active_page_role(uuid,text[]) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.protect_page_owner_membership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_page_id uuid;
  v_user_id uuid;
  v_role text;
  v_revoked_at timestamptz;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.role = 'owner' AND OLD.role <> 'owner'
     AND NOT public.has_active_page_role(OLD.page_id, ARRAY['owner']) THEN
    RAISE EXCEPTION 'only_an_active_page_owner_can_promote_an_owner' USING ERRCODE = '42501';
  END IF;
  IF TG_OP = 'DELETE' THEN
    v_page_id := OLD.page_id;
    v_user_id := OLD.user_id;
    v_role := OLD.role;
    v_revoked_at := OLD.revoked_at;
  ELSE
    v_page_id := OLD.page_id;
    v_user_id := OLD.user_id;
    v_role := OLD.role;
    v_revoked_at := OLD.revoked_at;
  END IF;

  IF v_role = 'owner' AND v_revoked_at IS NULL
     AND (TG_OP = 'DELETE' OR NEW.revoked_at IS NOT NULL OR NEW.role <> 'owner') THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.page_members pm
      WHERE pm.page_id = v_page_id
        AND pm.user_id <> v_user_id
        AND pm.role = 'owner'
        AND pm.revoked_at IS NULL
    ) THEN
      RAISE EXCEPTION 'page_must_retain_an_active_owner' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.protect_page_owner_membership() FROM PUBLIC;

DROP TRIGGER IF EXISTS page_members_protect_last_owner ON public.page_members;
CREATE TRIGGER page_members_protect_last_owner
BEFORE UPDATE OR DELETE ON public.page_members
FOR EACH ROW EXECUTE FUNCTION public.protect_page_owner_membership();

ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pages_public_or_member_read ON public.pages;
CREATE POLICY pages_public_or_member_read ON public.pages
FOR SELECT TO anon, authenticated
USING (
  (visibility IN ('public','unlisted') AND archived_at IS NULL)
  OR owner_user_id = (SELECT auth.uid())
  OR public.has_active_page_role(id, ARRAY['owner','admin','editor','member'])
);

DROP POLICY IF EXISTS pages_owner_create ON public.pages;
CREATE POLICY pages_owner_create ON public.pages
FOR INSERT TO authenticated
WITH CHECK (owner_user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS pages_owner_admin_update ON public.pages;
CREATE POLICY pages_owner_admin_update ON public.pages
FOR UPDATE TO authenticated
USING (public.has_active_page_role(id, ARRAY['owner','admin']))
WITH CHECK (public.has_active_page_role(id, ARRAY['owner','admin']));

DROP POLICY IF EXISTS page_members_self_or_admin_read ON public.page_members;
CREATE POLICY page_members_self_or_admin_read ON public.page_members
FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (role <> 'owner' AND public.has_active_page_role(page_id, ARRAY['owner','admin']))
);

DROP POLICY IF EXISTS page_members_initial_owner_insert ON public.page_members;
CREATE POLICY page_members_initial_owner_insert ON public.page_members
FOR INSERT TO authenticated
WITH CHECK (
  (role = 'owner' AND user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.pages p WHERE p.id = page_id AND p.owner_user_id = (SELECT auth.uid())))
  OR public.has_active_page_role(page_id, ARRAY['owner','admin'])
);

DROP POLICY IF EXISTS page_members_owner_admin_revoke ON public.page_members;
CREATE POLICY page_members_owner_admin_revoke ON public.page_members
FOR UPDATE TO authenticated
USING (
  public.has_active_page_role(page_id, ARRAY['owner'])
  OR (role <> 'owner' AND public.has_active_page_role(page_id, ARRAY['admin']))
)
WITH CHECK (
  public.has_active_page_role(page_id, ARRAY['owner','admin'])
  AND NOT (role = 'owner' AND user_id = (SELECT auth.uid()) AND revoked_at IS NOT NULL)
);

DROP POLICY IF EXISTS follows_read_own ON public.follows;
CREATE POLICY follows_read_own ON public.follows
FOR SELECT TO authenticated
USING (follower_user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS follows_create_own ON public.follows;
CREATE POLICY follows_create_own ON public.follows
FOR INSERT TO authenticated
WITH CHECK (
  follower_user_id = (SELECT auth.uid())
  AND (
    (creator_user_id IS NOT NULL AND creator_user_id <> (SELECT auth.uid()))
    OR (page_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.pages p
      WHERE p.id = page_id AND p.visibility IN ('public','unlisted') AND p.archived_at IS NULL
    ))
  )
);

DROP POLICY IF EXISTS follows_delete_own ON public.follows;
CREATE POLICY follows_delete_own ON public.follows
FOR DELETE TO authenticated
USING (follower_user_id = (SELECT auth.uid()));

GRANT SELECT ON public.pages TO anon, authenticated;
GRANT INSERT, UPDATE ON public.pages TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.page_members TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;

CREATE OR REPLACE VIEW public.public_content_catalog
WITH (security_invoker = true, security_barrier = true) AS
SELECT
  c.id,
  c.title,
  c.description,
  c.type,
  c.poster_url,
  c.trailer_url,
  c.duration,
  c.release_date,
  c.genres,
  c.created_at,
  c.creator_id AS creator_user_id,
  p.id AS creator_page_id,
  p.handle AS creator_page_handle,
  p.display_name AS creator_display_name,
  p.logo_url AS creator_logo_url
FROM public.content c
LEFT JOIN LATERAL (
  SELECT pg.id, pg.handle, pg.display_name, pg.logo_url
  FROM public.pages pg
  WHERE pg.owner_user_id = c.creator_id
    AND pg.visibility IN ('public','unlisted')
    AND pg.archived_at IS NULL
  ORDER BY pg.created_at, pg.id
  LIMIT 1
) p ON true
WHERE c.status = 'published'::content_status;

CREATE OR REPLACE VIEW public.public_screenings_catalog
WITH (security_invoker = true, security_barrier = true) AS
SELECT
  s.id,
  s.content_id,
  s.title,
  s.slug,
  s.description,
  s.poster_url,
  s.banner_url,
  s.trailer_url,
  s.release_date,
  s.screening_date,
  s.duration,
  s.location_pricing,
  s.status,
  s.event_type,
  s.lifecycle,
  s.live_price_ngn,
  s.live_price_usd,
  s.live_recording_status,
  s.live_started_at,
  s.live_ended_at,
  s.live_replay_ready_at,
  s.replay_price_ngn,
  s.replay_price_usd,
  s.replay_access_hours,
  s.refund_policy,
  s.cast_crew,
  s.gallery_images,
  s.age_rating,
  s.star_rating,
  s.review_count,
  s.allowed_countries,
  s.blocked_countries,
  s.cancelled_at,
  s.created_at,
  s.updated_at,
  s.base_price,
  s.base_currency,
  s.early_bird_price,
  s.early_bird_currency,
  s.early_bird_ends_at,
  s.early_bird_capacity,
  s.release_access_at,
  s.event_timezone,
  s.presale_enabled,
  s.sales_open_at,
  s.sales_close_at,
  s.replay_base_price,
  s.access_model,
  s.replay_access_model,
  s.event_visibility,
  s.invite_only,
  c.creator_id AS organizer_user_id,
  p.id AS organizer_page_id,
  p.handle AS organizer_page_handle,
  p.display_name AS organizer_display_name,
  p.logo_url AS organizer_logo_url
FROM public.screenings s
LEFT JOIN public.content c ON c.id = s.content_id
LEFT JOIN LATERAL (
  SELECT pg.id, pg.handle, pg.display_name, pg.logo_url
  FROM public.pages pg
  WHERE pg.owner_user_id = c.creator_id
    AND pg.visibility IN ('public','unlisted')
    AND pg.archived_at IS NULL
  ORDER BY pg.created_at, pg.id
  LIMIT 1
) p ON true
WHERE s.status = 'published'::text
  AND COALESCE(s.event_visibility, 'public'::text) = ANY (ARRAY['public'::text, 'unlisted'::text])
  AND COALESCE(s.invite_only, false) = false;

-- Preserve the existing public catalogue read contract.
GRANT SELECT ON public.public_content_catalog TO anon, authenticated;
GRANT SELECT ON public.public_screenings_catalog TO anon, authenticated;

COMMIT;
