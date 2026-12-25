import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type OnboardingCreatorType = "individual" | "organization" | "partner";
export type OnboardingDraft = {
  current_step?: number;
  creator_type?: OnboardingCreatorType;
  display_name?: string;
  handle?: string;
  bio?: string;
  category?: string;
  content_formats?: string[];
  distribution_intent?: string;
  verification_skipped?: boolean;
};

const ALLOWED_KEYS = [
  "current_step", "creator_type", "display_name", "handle", "bio",
  "category", "content_formats", "distribution_intent", "verification_skipped",
] as const;

function sanitizeDraft(input: unknown): OnboardingDraft {
  if (!input || typeof input !== "object") return {};
  const source = input as Record<string, unknown>;
  const clean: OnboardingDraft = {};
  if (typeof source.current_step === "number" && Number.isInteger(source.current_step)) clean.current_step = Math.min(9, Math.max(1, source.current_step));
  if (source.creator_type === "individual" || source.creator_type === "organization" || source.creator_type === "partner") clean.creator_type = source.creator_type;
  for (const key of ["display_name", "handle", "bio", "category", "distribution_intent"] as const) {
    if (typeof source[key] === "string") clean[key] = source[key].slice(0, key === "bio" ? 2000 : 160);
  }
  if (Array.isArray(source.content_formats)) clean.content_formats = source.content_formats.filter((v): v is string => typeof v === "string").slice(0, 30).map(v => v.slice(0, 80));
  if (typeof source.verification_skipped === "boolean") clean.verification_skipped = source.verification_skipped;
  return Object.fromEntries(ALLOWED_KEYS.filter(key => clean[key] !== undefined).map(key => [key, clean[key]])) as OnboardingDraft;
}

const storageKey = (userId: string) => `degame:onboarding-draft:${userId}`;

export function useOnboardingDraft() {
  const [userId, setUserId] = useState<string | null>(null);
  const [draft, setDraft] = useState<OnboardingDraft>({});
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => { if (active) setUserId(data.user?.id ?? null); }).catch(() => { if (active) setUserId(null); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) { hydrated.current = false; setUserId(session?.user?.id ?? null); }
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!userId) { setDraft({}); hydrated.current = true; return; }
    let active = true;
    hydrated.current = false;
    const local = () => {
      try { const raw = localStorage.getItem(storageKey(userId)); return raw ? sanitizeDraft(JSON.parse(raw)) : {}; }
      catch { return {}; }
    };
    (async () => {
      try {
        const { data, error } = await (supabase as any).from("creator_onboarding_drafts").select("*").eq("user_id", userId).maybeSingle();
        if (error) throw error;
        if (active && data) {
          const remote = sanitizeDraft(data);
          setDraft(remote);
          try { localStorage.setItem(storageKey(userId), JSON.stringify(remote)); } catch { /* storage may be unavailable */ }
        } else if (active) setDraft(local());
        if (active) setLoadError(null);
      } catch (error) {
        if (active) {
          setDraft(local());
          setLoadError(error instanceof Error ? error.message : "Draft sync unavailable; using this device's saved draft.");
        }
      } finally { if (active) hydrated.current = true; }
    })();
    return () => { active = false; };
  }, [userId]);

  const updateDraft = useCallback((updates: Partial<OnboardingDraft>) => {
    setDraft(previous => {
      const next = sanitizeDraft({ ...previous, ...updates });
      if (userId) {
        try { localStorage.setItem(storageKey(userId), JSON.stringify(next)); } catch { setLoadError("Device storage is unavailable."); }
      }
      return next;
    });
  }, [userId]);

  useEffect(() => {
    if (!userId || !hydrated.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setIsSaving(true);
      try {
        const safe = sanitizeDraft(draft);
        const { error } = await (supabase as any).from("creator_onboarding_drafts").upsert(
          { user_id: userId, ...safe, updated_at: new Date().toISOString() },
          { onConflict: "user_id" },
        );
        if (error) throw error;
        setLastSavedAt(new Date());
        setLoadError(null);
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : "Draft sync failed; your device copy is retained.");
      } finally { setIsSaving(false); }
    }, 600);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [draft, userId]);

  const clearDraft = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    if (userId) {
      try { localStorage.removeItem(storageKey(userId)); } catch { /* ignore */ }
      try {
        const { error } = await (supabase as any).from("creator_onboarding_drafts").delete().eq("user_id", userId);
        if (error) throw error;
      } catch (error) { setLoadError(error instanceof Error ? error.message : "Could not clear the synced draft."); }
    }
    setDraft({});
    setLastSavedAt(null);
  }, [userId]);

  return { draft, updateDraft, clearDraft, isSaving, lastSavedAt, loadError };
}
