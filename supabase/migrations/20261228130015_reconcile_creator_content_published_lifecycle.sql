-- Keep creator publishing and admin moderation on one canonical published lifecycle state.
-- status='published' is the existing authoritative publication marker. Reconcile only
-- rows whose status already says published; no other content fields are changed.

-- Historical rows already have status='published'. Temporarily suspend only the
-- lifecycle guard and updated_at trigger while correcting the single inconsistent
-- lifecycle_state column. DDL and UPDATE execute in this migration transaction.
ALTER TABLE public.content DISABLE TRIGGER content_creator_lifecycle_guard;
ALTER TABLE public.content DISABLE TRIGGER update_content_updated_at;

DO $$
DECLARE
  v_before bigint;
  v_updated bigint;
  v_after bigint;
BEGIN
  SELECT count(*) INTO v_before FROM public.content
  WHERE status = 'published' AND lifecycle_state = 'DRAFT';

  UPDATE public.content
  SET lifecycle_state = 'PUBLISHED'::public.creator_content_lifecycle
  WHERE status = 'published' AND lifecycle_state = 'DRAFT';

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  SELECT count(*) INTO v_after FROM public.content
  WHERE status = 'published' AND lifecycle_state = 'DRAFT';

  RAISE NOTICE 'Published lifecycle reconciliation: before=%, updated=%, remaining_mismatch=%',
    v_before, v_updated, v_after;
END;
$$;

ALTER TABLE public.content ENABLE TRIGGER content_creator_lifecycle_guard;
ALTER TABLE public.content ENABLE TRIGGER update_content_updated_at;

CREATE OR REPLACE FUNCTION public.publish_creator_content(p_content_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'storage', 'pg_temp'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_content public.content%rowtype;
  v_has_master boolean := false;
  v_has_screening boolean := false;
BEGIN
  IF v_user IS NULL
     OR NOT public.is_approved_creator(v_user)
     OR NOT EXISTS (
       SELECT 1 FROM public.user_roles
       WHERE user_id = v_user AND role = 'creator'::public.app_role
     ) THEN
    RAISE EXCEPTION 'approved_creator_required' USING errcode = '42501';
  END IF;

  SELECT * INTO v_content
  FROM public.content
  WHERE id = p_content_id AND creator_id = v_user
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'content_not_found';
  END IF;

  IF v_content.status NOT IN ('draft', 'processing', 'scheduled') THEN
    RAISE EXCEPTION 'content_not_publishable';
  END IF;

  IF nullif(trim(v_content.title), '') IS NULL THEN
    RAISE EXCEPTION 'content_title_required';
  END IF;

  IF v_content.poster_url IS NULL AND v_content.type <> 'live' THEN
    RAISE EXCEPTION 'content_poster_required';
  END IF;

  IF v_content.type IN ('movie', 'episode', 'short', 'vod') THEN
    IF v_content.video_url IS NULL THEN
      RAISE EXCEPTION 'content_master_required';
    END IF;
    SELECT EXISTS (
      SELECT 1 FROM storage.objects o
      WHERE o.bucket_id = 'creator-masters'
        AND o.name = v_content.video_url
        AND o.owner = v_user
        AND o.archived_at IS NULL
        AND coalesce(o.is_delete_marker, false) = false
    ) INTO v_has_master;
    IF NOT v_has_master THEN
      RAISE EXCEPTION 'master_media_missing';
    END IF;
  ELSIF v_content.type = 'trailer' THEN
    IF v_content.video_url IS NULL AND v_content.trailer_url IS NULL THEN
      RAISE EXCEPTION 'trailer_asset_required';
    END IF;
    IF v_content.video_url IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1 FROM storage.objects o
        WHERE o.bucket_id = 'creator-masters'
          AND o.name = v_content.video_url
          AND o.owner = v_user
          AND o.archived_at IS NULL
          AND coalesce(o.is_delete_marker, false) = false
      ) INTO v_has_master;
      IF NOT v_has_master THEN
        RAISE EXCEPTION 'master_media_missing';
      END IF;
    END IF;
  ELSIF v_content.type = 'live' THEN
    NULL;
  ELSIF v_content.type = 'series' THEN
    IF jsonb_typeof(coalesce(v_content.metadata, '{}'::jsonb)) <> 'object' THEN
      RAISE EXCEPTION 'invalid_series_metadata';
    END IF;
  ELSE
    RAISE EXCEPTION 'unsupported_content_type';
  END IF;

  IF coalesce(v_content.metadata->>'rights_declaration', '') = '' THEN
    RAISE EXCEPTION 'rights_declaration_required';
  END IF;

  -- Both state columns transition in the same row update/transaction.
  UPDATE public.content
  SET status = 'published',
      lifecycle_state = 'PUBLISHED'::public.creator_content_lifecycle,
      updated_at = now()
  WHERE id = p_content_id;

  UPDATE public.filmmaker_submissions
  SET status = 'approved'
  WHERE content_id = p_content_id
    AND status IN ('pending', 'approved');

  INSERT INTO public.audit_logs(user_id, action, entity_type, entity_id, new_data)
  VALUES (
    v_user,
    'creator.content.published',
    'content',
    p_content_id,
    jsonb_build_object(
      'tenant_id', v_content.tenant_id,
      'content_type', v_content.type,
      'publication_policy', 'verified_creator_self_publish',
      'automated_validation', true
    )
  );

  RETURN jsonb_build_object(
    'content_id', p_content_id,
    'status', 'published',
    'lifecycle_state', 'PUBLISHED',
    'share_path', '/content/' || p_content_id::text
  );
END;
$function$;
