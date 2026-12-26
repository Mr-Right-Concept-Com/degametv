const CHALLENGE_ACTIONS = new Set([
  "list_mine",
  "create",
  "publish",
  "close",
  "start_judging",
  "enter",
  "submit",
  "invite_judge",
  "accept_judge",
  "score",
  "publish_results",
  "dispute",
  "resolve_dispute",
  "create_reward",
  "fulfill_reward",
  "reverse_reward",
]);

const CHALLENGE_TYPES = new Set(["individual", "team", "open_submission", "bracket", "judged"]);
const VISIBILITIES = new Set(["public", "unlisted", "private"]);
const SLUG_PATTERN = /^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDateTime(value: unknown): boolean {
  return typeof value === "string" && value.length > 0 && Number.isFinite(Date.parse(value));
}

/**
 * Cheap, dependency-free request gate for the challenge Edge Function.
 * The full Zod discriminated union remains the canonical validator after this
 * check; this preflight prevents obviously malformed envelopes and create
 * payloads from triggering dependency imports or any Supabase request.
 */
export function isChallengeLifecyclePreflightValid(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value) || typeof value.action !== "string" || !CHALLENGE_ACTIONS.has(value.action)) {
    return false;
  }

  if (value.action === "submit") {
    if (typeof value.challengeId !== "string" || !UUID_PATTERN.test(value.challengeId)) return false;
    if (typeof value.entryId !== "string" || !UUID_PATTERN.test(value.entryId)) return false;
    if (value.contentId !== undefined && (typeof value.contentId !== "string" || !UUID_PATTERN.test(value.contentId))) return false;
    if (value.submissionUrl !== undefined) {
      if (typeof value.submissionUrl !== "string" || value.submissionUrl.length > 2048) return false;
      try { new URL(value.submissionUrl); } catch { return false; }
    }
    if (value.description !== undefined && (typeof value.description !== "string" || value.description.length > 4000)) return false;
    return value.contentId !== undefined || value.submissionUrl !== undefined;
  }

  if (value.action !== "create") return true;

  const title = value.title;
  const slug = value.slug;
  if (typeof title !== "string" || title.trim().length < 3 || title.trim().length > 160) return false;
  if (typeof slug !== "string" || !SLUG_PATTERN.test(slug)) return false;
  if (typeof value.challengeType !== "string" || !CHALLENGE_TYPES.has(value.challengeType)) return false;

  if (value.visibility !== undefined && (typeof value.visibility !== "string" || !VISIBILITIES.has(value.visibility))) return false;
  if (value.description !== undefined && (typeof value.description !== "string" || value.description.length > 8000)) return false;
  if (value.rules !== undefined && !isRecord(value.rules)) return false;
  if (value.pageId !== undefined && (typeof value.pageId !== "string" || !UUID_PATTERN.test(value.pageId))) return false;
  if (value.startsAt !== undefined && !isDateTime(value.startsAt)) return false;
  if (value.endsAt !== undefined && !isDateTime(value.endsAt)) return false;
  if (value.judgingEndsAt !== undefined && !isDateTime(value.judgingEndsAt)) return false;
  if (value.entryLimit !== undefined && (typeof value.entryLimit !== "number" || !Number.isInteger(value.entryLimit) || value.entryLimit <= 0)) return false;
  if (value.currency !== undefined && (typeof value.currency !== "string" || !/^[A-Z]{3}$/.test(value.currency))) return false;

  return true;
}

/** Returns true when a related challenge-entry row belongs to the caller. */
export function isSubmissionOwnedByUser(relatedEntries: unknown, userId: string): boolean {
  const entries = Array.isArray(relatedEntries)
    ? relatedEntries
    : isRecord(relatedEntries)
      ? [relatedEntries]
      : [];
  return entries.some((entry) => isRecord(entry) && entry.entrant_user_id === userId);
}
