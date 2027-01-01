-- Atomic, idempotent challenge result publication.
BEGIN;

CREATE OR REPLACE FUNCTION public.publish_challenge_results(p_challenge_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_challenge public.challenges%ROWTYPE;
  v_results jsonb;
  v_count integer;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'service_role_required' USING ERRCODE = '42501';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_challenge_id::text, 0));
  SELECT * INTO v_challenge
  FROM public.challenges
  WHERE id = p_challenge_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'challenge_not_found' USING ERRCODE = 'P0002';
  END IF;

  IF v_challenge.status = 'published' THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', r.id, 'entry_id', r.entry_id, 'rank', r.rank,
      'aggregate_score', r.aggregate_score, 'decision', r.decision,
      'published_at', r.published_at
    ) ORDER BY r.rank), '[]'::jsonb)
    INTO v_results
    FROM public.challenge_results r
    WHERE r.challenge_id = p_challenge_id AND r.published_at IS NOT NULL;
    RETURN jsonb_build_object('already_published', true, 'results', v_results);
  END IF;

  IF v_challenge.status NOT IN ('closed', 'judging') THEN
    RAISE EXCEPTION 'challenge_not_ready_for_results' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.challenge_disputes d
    WHERE d.challenge_id = p_challenge_id
      AND d.status IN ('open', 'investigating')
  ) THEN
    RAISE EXCEPTION 'unresolved_disputes_block_publication' USING ERRCODE = '22023';
  END IF;

  WITH aggregates AS (
    SELECT s.entry_id,
      ROUND(AVG(sc.score)::numeric, 3) AS aggregate_score
    FROM public.challenge_submissions s
    JOIN public.challenge_scores sc ON sc.submission_id = s.id
    JOIN public.challenge_entries e ON e.id = s.entry_id
    WHERE s.challenge_id = p_challenge_id
      AND s.status IN ('submitted', 'under_review', 'accepted')
      AND e.status NOT IN ('withdrawn', 'disqualified')
    GROUP BY s.entry_id
  ),
  ranked AS (
    SELECT entry_id, aggregate_score,
      ROW_NUMBER() OVER (ORDER BY aggregate_score DESC, entry_id ASC) AS rank
    FROM aggregates
  )
  INSERT INTO public.challenge_results
    (challenge_id, entry_id, rank, aggregate_score, decision, published_at)
  SELECT p_challenge_id, entry_id, rank, aggregate_score,
    CASE WHEN rank = 1 THEN 'winner'
         WHEN rank = 2 THEN 'runner_up'
         ELSE 'finalist' END,
    now()
  FROM ranked
  ON CONFLICT (challenge_id, entry_id) DO UPDATE
    SET rank = EXCLUDED.rank,
        aggregate_score = EXCLUDED.aggregate_score,
        decision = EXCLUDED.decision,
        published_at = EXCLUDED.published_at;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN
    RAISE EXCEPTION 'no_eligible_scored_submissions' USING ERRCODE = '22023';
  END IF;

  UPDATE public.challenges
  SET status = 'published', updated_at = now()
  WHERE id = p_challenge_id;

  UPDATE public.challenge_entries e
  SET status = CASE WHEN r.rank = 1 THEN 'winner' ELSE 'finalist' END,
      updated_at = now()
  FROM public.challenge_results r
  WHERE r.challenge_id = p_challenge_id
    AND r.entry_id = e.id
    AND r.challenge_id = e.challenge_id
    AND r.published_at IS NOT NULL;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', r.id, 'entry_id', r.entry_id, 'rank', r.rank,
    'aggregate_score', r.aggregate_score, 'decision', r.decision,
    'published_at', r.published_at
  ) ORDER BY r.rank), '[]'::jsonb)
  INTO v_results
  FROM public.challenge_results r
  WHERE r.challenge_id = p_challenge_id AND r.published_at IS NOT NULL;

  RETURN jsonb_build_object('already_published', false, 'results', v_results);
END;
$$;

REVOKE ALL ON FUNCTION public.publish_challenge_results(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.publish_challenge_results(uuid) TO service_role;

COMMIT;