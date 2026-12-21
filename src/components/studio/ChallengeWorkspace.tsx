import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Trophy, RefreshCw } from "lucide-react";

type Challenge = {
  id: string; title: string; slug: string; status: string;
  challenge_type: string; starts_at: string | null; ends_at: string | null;
  created_at: string;
};

export function ChallengeWorkspace() {
  const [rows, setRows] = useState<Challenge[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [challengeType, setChallengeType] = useState("judged");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    const { data, error: invokeError } = await supabase.functions.invoke("challenge-lifecycle", { body: { action: "list_mine" } });
    if (invokeError || data?.success !== true || !Array.isArray(data.challenges)) {
      setRows([]); setError("Your challenges could not be loaded. Retry to check again.");
    } else setRows(data.challenges as Challenge[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const create = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError(null); setNotice(null);
    const { data, error: invokeError } = await supabase.functions.invoke("challenge-lifecycle", {
      body: { action: "create", title: title.trim(), slug: slug.trim().toLowerCase(), challengeType, visibility: "public" },
    });
    if (invokeError || data?.success !== true) {
      setError(data?.error || invokeError?.message || "Challenge could not be created.");
    } else {
      setTitle(""); setSlug(""); setNotice("Challenge created as a draft.");
      await load();
    }
    setSaving(false);
  };

  const transition = async (challengeId: string, action: "publish" | "close" | "start_judging") => {
    setBusyId(challengeId); setError(null); setNotice(null);
    const { data, error: invokeError } = await supabase.functions.invoke("challenge-lifecycle", { body: { action, challengeId } });
    if (invokeError || data?.success !== true) setError(data?.error || invokeError?.message || "Challenge could not be updated.");
    else { setNotice("Challenge status updated."); await load(); }
    setBusyId(null);
  };

  return <section aria-labelledby="challenge-workspace-title" className="mt-8 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 id="challenge-workspace-title" className="flex items-center gap-2 text-lg font-semibold"><Trophy className="h-5 w-5 text-primary" />Challenges & competitions</h2><p className="text-sm text-muted-foreground">Create and manage judged competitions from Creator Studio.</p></div>
      <Button type="button" size="sm" variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
    </div>
    <Card><CardContent className="p-5">
      <form onSubmit={create} className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1"><Label htmlFor="challenge-title">Challenge title</Label><Input id="challenge-title" value={title} onChange={e => setTitle(e.target.value)} minLength={3} maxLength={160} required placeholder="e.g. DeGame Creator Challenge" /></div>
        <div className="space-y-1"><Label htmlFor="challenge-slug">URL slug</Label><Input id="challenge-slug" value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} pattern="[a-z0-9]+([a-z0-9-]*[a-z0-9])?" required placeholder="creator-challenge" /></div>
        <div className="space-y-1"><Label htmlFor="challenge-type">Format</Label><select id="challenge-type" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={challengeType} onChange={e => setChallengeType(e.target.value)}><option value="judged">Judged competition</option><option value="individual">Individual</option><option value="team">Team</option><option value="open_submission">Open submission</option><option value="bracket">Bracket</option></select></div>
        <div className="flex items-end"><Button type="submit" disabled={saving || title.trim().length < 3 || !slug.trim()}>{saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating…</> : "Create challenge"}</Button></div>
      </form>
    </CardContent></Card>
    {error && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-primary/30 p-3 text-sm">{notice}</p>}
    <Card><CardContent className="p-5">
      {loading ? <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading challenges…</div> : rows.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No challenges created yet.</p> : <div className="divide-y">{rows.map(row => <article key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
        <div className="min-w-0"><h3 className="truncate font-medium">{row.title}</h3><p className="text-xs text-muted-foreground">{row.slug} · {row.challenge_type.replaceAll("_", " ")} · <span className="capitalize">{row.status}</span></p></div>
        <div className="flex flex-wrap gap-2">
          {row.status === "draft" && <Button size="sm" onClick={() => void transition(row.id, "publish")} disabled={busyId === row.id}>Publish</Button>}
          {row.status === "open" && <Button size="sm" variant="outline" onClick={() => void transition(row.id, "close")} disabled={busyId === row.id}>Close entries</Button>}
          {row.status === "closed" && <Button size="sm" onClick={() => void transition(row.id, "start_judging")} disabled={busyId === row.id}>Start judging</Button>}
        </div>
      </article>)}</div>}
    </CardContent></Card>
  </section>;
}
