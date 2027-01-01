DO $migration$
DECLARE
  v_definition text;
  v_needle text := $needle$
  UPDATE public.content
  SET status = 'published',
      lifecycle_state = 'PUBLISHED'::public.creator_content_lifecycle,
      updated_at = now()
  WHERE id = p_content_id;
$needle$;
  v_replacement text := $replacement$
  -- The guard permits DRAFT -> REVIEW -> APPROVED -> PUBLISHED.
  -- Complete the transitions only after all creator self-publish validations pass.
  IF v_content.lifecycle_state = 'DRAFT' THEN
    UPDATE public.content SET lifecycle_state = 'REVIEW'::public.creator_content_lifecycle
    WHERE id = p_content_id;
    v_content.lifecycle_state := 'REVIEW';
  END IF;

  IF v_content.lifecycle_state = 'REVIEW' THEN
    UPDATE public.content SET lifecycle_state = 'APPROVED'::public.creator_content_lifecycle
    WHERE id = p_content_id;
    v_content.lifecycle_state := 'APPROVED';
  END IF;

  IF v_content.lifecycle_state NOT IN ('APPROVED', 'SCHEDULED', 'UPDATED') THEN
    RAISE EXCEPTION 'content_lifecycle_not_publishable:%', v_content.lifecycle_state
      USING errcode = '23514';
  END IF;

  UPDATE public.content
  SET status = 'published',
      lifecycle_state = 'PUBLISHED'::public.creator_content_lifecycle,
      updated_at = now()
  WHERE id = p_content_id;
$replacement$;
BEGIN
  SELECT pg_get_functiondef('public.publish_creator_content(uuid)'::regprocedure)
  INTO v_definition;
  IF position(v_needle IN v_definition) > 0 THEN
    v_definition := replace(v_definition, v_needle, v_replacement);
    EXECUTE v_definition;
  ELSIF position('content_lifecycle_not_publishable' IN v_definition) = 0 THEN
    RAISE EXCEPTION 'publish_function_patch_target_not_found';
  END IF;
END;
$migration$;