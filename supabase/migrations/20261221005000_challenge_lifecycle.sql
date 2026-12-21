-- Canonical challenge and competition lifecycle.
-- Mutations are server-mediated; client roles receive read-only access under RLS.
BEGIN;

CREATE TABLE public.challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  page_id uuid REFERENCES public.pages(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 3 AND 160),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$'),
  description text NOT NULL DEFAULT '',
  rules jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(rules) = 'object'),
  challenge_type text NOT NULL CHECK (challenge_type IN ('individual','team','open_submission','bracket','judged')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','open','closed','judging','published','cancelled')),
  visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','unlisted','private')),
  starts_at timestamptz,
  ends_at timestamptz,
  judging_ends_at timestamptz,
  entry_limit integer CHECK (entry_limit IS NULL OR entry_limit > 0),
  currency text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organizer_user_id, slug),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at),
  CHECK (judging_ends_at IS NULL OR ends_at IS NULL OR judging_ends_at >= ends_at)
);

CREATE TABLE public.challenge_judges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  judge_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  invited_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','accepted','declined','revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (challenge_id, judge_user_id)
);

CREATE TABLE public.challenge_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  entrant_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  team_page_id uuid REFERENCES public.pages(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'entered' CHECK (status IN ('entered','withdrawn','disqualified','submitted','finalist','winner')),
  entered_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (challenge_id, entrant_user_id),
  UNIQUE (id, challenge_id)
);

CREATE TABLE public.challenge_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid NOT NULL,
  challenge_id uuid NOT NULL,
  submitter_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  content_id uuid REFERENCES public.content(id) ON DELETE SET NULL,
  submission_url text,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','accepted','rejected','withdrawn')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (entry_id, challenge_id) REFERENCES public.challenge_entries(id, challenge_id) ON DELETE CASCADE,
  CHECK (content_id IS NOT NULL OR submission_url IS NOT NULL)
);

CREATE TABLE public.challenge_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.challenge_submissions(id) ON DELETE CASCADE,
  judge_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  score numeric(10,3) NOT NULL CHECK (score >= 0 AND score <= 1000000),
  rubric jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(rubric) = 'object'),
  feedback text NOT NULL DEFAULT '',
  scored_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (submission_id, judge_user_id)
);

CREATE TABLE public.challenge_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL,
  rank integer NOT NULL CHECK (rank > 0),
  aggregate_score numeric(12,3) NOT NULL CHECK (aggregate_score >= 0),
  decision text NOT NULL CHECK (decision IN ('winner','runner_up','finalist','honourable_mention','disqualified')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (entry_id, challenge_id) REFERENCES public.challenge_entries(id, challenge_id) ON DELETE CASCADE,
  UNIQUE (challenge_id, entry_id),
  UNIQUE (challenge_id, rank)
);

CREATE TABLE public.challenge_disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL,
  raised_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 10 AND 5000),
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(evidence) = 'array'),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','investigating','upheld','rejected','withdrawn')),
  resolution text,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (entry_id, challenge_id) REFERENCES public.challenge_entries(id, challenge_id) ON DELETE CASCADE
);

CREATE TABLE public.challenge_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL,
  reward_type text NOT NULL CHECK (reward_type IN ('wallet_credit','loyalty_points','physical','digital','recognition')),
  amount_minor bigint CHECK (amount_minor IS NULL OR amount_minor > 0),
  currency text,
  points integer CHECK (points IS NULL OR points > 0),
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','fulfilled','failed','cancelled')),
  personal_wallet_ledger_id uuid REFERENCES public.personal_wallet_ledger(id) ON DELETE RESTRICT,
  fulfilled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (entry_id, challenge_id) REFERENCES public.challenge_entries(id, challenge_id) ON DELETE CASCADE,
  CHECK (
    (reward_type = 'wallet_credit' AND amount_minor IS NOT NULL AND currency IS NOT NULL)
    OR (reward_type = 'loyalty_points' AND points IS NOT NULL)
    OR reward_type IN ('physical','digital','recognition')
  )
);

CREATE TABLE public.challenge_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  action text NOT NULL,
  event_data jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(event_data) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX challenge_status_schedule_idx ON public.challenges(status, starts_at, ends_at);
CREATE INDEX challenge_entries_challenge_status_idx ON public.challenge_entries(challenge_id, status, entered_at);
CREATE INDEX challenge_submissions_challenge_status_idx ON public.challenge_submissions(challenge_id, status, submitted_at);
CREATE INDEX challenge_scores_submission_idx ON public.challenge_scores(submission_id);
CREATE INDEX challenge_results_public_idx ON public.challenge_results(challenge_id, published_at, rank);
CREATE INDEX challenge_disputes_open_idx ON public.challenge_disputes(challenge_id, status, created_at);
CREATE INDEX challenge_rewards_entry_idx ON public.challenge_rewards(entry_id, status);
CREATE INDEX challenge_audit_challenge_idx ON public.challenge_audit_events(challenge_id, created_at DESC);

ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_judges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_audit_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.challenges, public.challenge_judges, public.challenge_entries,
 public.challenge_submissions, public.challenge_scores, public.challenge_results,
 public.challenge_disputes, public.challenge_rewards, public.challenge_audit_events
 FROM anon, authenticated;
GRANT SELECT ON public.challenges, public.challenge_entries, public.challenge_submissions,
 public.challenge_judges, public.challenge_scores, public.challenge_results, public.challenge_disputes,
 public.challenge_rewards TO anon, authenticated;
GRANT ALL ON public.challenges, public.challenge_judges, public.challenge_entries,
 public.challenge_submissions, public.challenge_scores, public.challenge_results,
 public.challenge_disputes, public.challenge_rewards, public.challenge_audit_events
 TO service_role;

CREATE POLICY challenges_public_read ON public.challenges FOR SELECT TO anon
 USING (visibility = 'public' AND status IN ('open','closed','judging','published'));
CREATE POLICY challenges_authenticated_read ON public.challenges FOR SELECT TO authenticated
 USING (
   (visibility <> 'private' AND status IN ('open','closed','judging','published'))
   OR organizer_user_id = (SELECT auth.uid())
   OR (page_id IS NOT NULL AND public.has_active_page_role(page_id, ARRAY['owner','admin','editor','member']))
 );
CREATE POLICY challenge_entries_read ON public.challenge_entries FOR SELECT TO authenticated
 USING (
   entrant_user_id = (SELECT auth.uid())
   OR EXISTS (SELECT 1 FROM public.challenges c WHERE c.id = challenge_id AND c.organizer_user_id = (SELECT auth.uid()))
   OR EXISTS (SELECT 1 FROM public.challenge_judges j WHERE j.challenge_id = challenge_id AND j.judge_user_id = (SELECT auth.uid()) AND j.status = 'accepted')
 );
CREATE POLICY challenge_submissions_read ON public.challenge_submissions FOR SELECT TO authenticated
 USING (
   submitter_user_id = (SELECT auth.uid())
   OR EXISTS (SELECT 1 FROM public.challenges c WHERE c.id = challenge_id AND c.organizer_user_id = (SELECT auth.uid()))
   OR EXISTS (SELECT 1 FROM public.challenge_judges j WHERE j.challenge_id = challenge_id AND j.judge_user_id = (SELECT auth.uid()) AND j.status = 'accepted')
 );
CREATE POLICY challenge_judges_read ON public.challenge_judges FOR SELECT TO authenticated
 USING (judge_user_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.challenges c WHERE c.id = challenge_id AND c.organizer_user_id = (SELECT auth.uid())));
CREATE POLICY challenge_scores_read ON public.challenge_scores FOR SELECT TO authenticated
 USING (
   judge_user_id = (SELECT auth.uid())
   OR EXISTS (SELECT 1 FROM public.challenge_submissions s JOIN public.challenges c ON c.id = s.challenge_id WHERE s.id = submission_id AND c.organizer_user_id = (SELECT auth.uid()))
 );
CREATE POLICY challenge_results_public_read ON public.challenge_results FOR SELECT TO anon, authenticated
 USING (published_at IS NOT NULL);
CREATE POLICY challenge_disputes_read ON public.challenge_disputes FOR SELECT TO authenticated
 USING (raised_by = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.challenges c WHERE c.id = challenge_id AND c.organizer_user_id = (SELECT auth.uid())));
CREATE POLICY challenge_rewards_read ON public.challenge_rewards FOR SELECT TO authenticated
 USING (
   EXISTS (SELECT 1 FROM public.challenge_entries e WHERE e.id = entry_id AND e.entrant_user_id = (SELECT auth.uid()))
   OR EXISTS (SELECT 1 FROM public.challenges c WHERE c.id = challenge_id AND c.organizer_user_id = (SELECT auth.uid()))
 );
CREATE POLICY challenge_audit_read ON public.challenge_audit_events FOR SELECT TO authenticated
 USING (EXISTS (SELECT 1 FROM public.challenges c WHERE c.id = challenge_id AND c.organizer_user_id = (SELECT auth.uid())));

COMMIT;
