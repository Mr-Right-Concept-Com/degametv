import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, ExternalLink, Loader2, Link2 } from "lucide-react";
import { PageTeamPanel, MyPageInvitations } from "@/features/pages/PageTeamPanel";
import { PageStorefrontEditor } from "@/features/pages/PageStorefrontEditor";

type PageRecord = {
  id: string;
  handle: string;
  display_name: string;
  page_type: "company" | "studio" | "event_organizer" | "church_ngo" | "school" | "other";
  description: string | null;
  verification: "verified" | "unverified" | "pending" | "suspended";
  visibility: "public" | "unlisted" | "private";
  studio_account_id: string | null;
};

const pageInput = z.object({
  handle: z.string().trim().toLowerCase().min(1).max(80).regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, "Use lowercase letters, numbers and internal hyphens."),
  display_name: z.string().trim().min(2).max(160),
  page_type: z.enum(["company", "studio", "event_organizer", "church_ngo", "school", "other"]),
  description: z.string().trim().max(2000),
});

const db = supabase as unknown as SupabaseClient;
const PAGE_COLUMNS = "id,handle,display_name,page_type,description,verification,visibility,studio_account_id";

export function CanonicalPageManager({ studioAccountId, canCreate }: { studioAccountId: string; canCreate: boolean }) {
  const { user } = useAuth();
  const [page, setPage] = useState<PageRecord | null>(null);
  const [unlinkedPages, setUnlinkedPages] = useState<PageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [form, setForm] = useState({ handle: "", display_name: "", page_type: "studio" as PageRecord["page_type"], description: "" });

  const load = useCallback(async () => {
    if (!user?.id || !studioAccountId) { setPage(null); setUnlinkedPages([]); setLoading(false); return; }
    setLoading(true);
    setError("");
    setLoadFailed(false);
    const [linked, unlinked] = await Promise.all([
      db.from("pages").select(PAGE_COLUMNS).eq("studio_account_id", studioAccountId).is("archived_at", null).maybeSingle(),
      db.from("pages").select(PAGE_COLUMNS).eq("owner_user_id", user.id).is("studio_account_id", null).is("archived_at", null).order("created_at", { ascending: true }),
    ]);
    if (linked.error || unlinked.error) {
      setError("Canonical Page records could not be loaded. Check the Page permissions and retry.");
      setLoadFailed(true);
      setPage(null);
      setUnlinkedPages([]);
    } else {
      setPage(linked.data as PageRecord | null);
      setUnlinkedPages((unlinked.data ?? []) as PageRecord[]);
    }
    setLoading(false);
  }, [studioAccountId, user?.id]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!page) return;
    setForm({
      handle: page.handle,
      display_name: page.display_name,
      page_type: page.page_type,
      description: page.description ?? "",
    });
  }, [page]);

  const createPage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user?.id || !canCreate || saving) return;
    const parsed = pageInput.safeParse(form);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the Page details."); return; }
    setSaving(true);
    setError("");
    try {
      const { data, error: insertError } = await db.from("pages").insert({
        ...parsed.data,
        owner_user_id: user.id,
        studio_account_id: studioAccountId,
        visibility: "public",
      }).select(PAGE_COLUMNS).single();
      if (insertError) {
        setError(insertError.code === "23505"
          ? "That handle or Studio account is already connected to a Page. Refresh to load the existing Page."
          : "The Page could not be created. Confirm that your Studio account is approved and that you own it.");
        return;
      }
      setPage(data as PageRecord);
      setUnlinkedPages([]);
    } catch {
      setError("The Page could not be created. Please retry.");
    } finally {
      setSaving(false);
    }
  };

  const updatePage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!page || saving) return;
    const parsed = pageInput.safeParse(form);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the Page details."); return; }
    setSaving(true);
    setError("");
    try {
      const { data, error: updateError } = await db.from("pages")
        .update(parsed.data)
        .eq("id", page.id)
        .select(PAGE_COLUMNS)
        .single();
      if (updateError) {
        setError(updateError.code === "23505" ? "That public handle is already in use." : "Page details could not be saved. Confirm your Page owner permission and retry.");
        return;
      }
      setPage(data as PageRecord);
    } catch {
      setError("Page details could not be saved. Please retry.");
    } finally {
      setSaving(false);
    }
  };

  const connectPage = async (candidate: PageRecord) => {
    if (!canCreate || saving) return;
    setSaving(true);
    setError("");
    try {
      const { data, error: updateError } = await db.from("pages")
        .update({ studio_account_id: studioAccountId })
        .eq("id", candidate.id)
        .eq("owner_user_id", user?.id ?? "")
        .is("studio_account_id", null)
        .select(PAGE_COLUMNS)
        .maybeSingle();
      if (updateError || !data) {
        setError("This Page could not be connected. It may already belong to another Studio account or your owner permission changed.");
        return;
      }
      setPage(data as PageRecord);
      setUnlinkedPages((rows) => rows.filter((row) => row.id !== candidate.id));
    } catch {
      setError("The Page could not be connected. Please retry.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" />Canonical public Page</CardTitle>
        <CardDescription>Use one Page identity linked to this existing Studio account. Page ownership and access are enforced by database RLS.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading Page…</div> : loadFailed && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 text-sm text-destructive"><p>{error}</p><Button size="sm" variant="outline" onClick={() => void load()}>Retry Page lookup</Button></div>}
        {!loading && page && <div className="space-y-4 rounded-xl border p-4">
          <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{page.display_name}</h3><Badge variant={page.verification === "verified" ? "default" : "secondary"}>{page.verification}</Badge><Badge variant="outline">{page.visibility}</Badge></div>
          <p className="text-sm text-muted-foreground">@{page.handle} · {page.page_type.replaceAll("_", " ")}</p>
          <Button asChild size="sm" variant="outline"><a href={"/creator/" + encodeURIComponent(page.handle)} target="_blank" rel="noreferrer">Open public Page <ExternalLink className="ml-2 h-3.5 w-3.5" /></a></Button>
          <form className="grid gap-3 border-t pt-4 sm:grid-cols-2" onSubmit={updatePage}>
            <div className="space-y-1"><Label htmlFor="edit-page-name">Page name</Label><Input id="edit-page-name" required maxLength={160} value={form.display_name} onChange={(e) => setForm((v) => ({ ...v, display_name: e.target.value }))} /></div>
            <div className="space-y-1"><Label htmlFor="edit-page-handle">Public handle</Label><Input id="edit-page-handle" required maxLength={80} value={form.handle} onChange={(e) => setForm((v) => ({ ...v, handle: e.target.value }))} autoCapitalize="none" /></div>
            <div className="space-y-1"><Label htmlFor="edit-page-type">Page type</Label><select id="edit-page-type" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.page_type} onChange={(e) => setForm((v) => ({ ...v, page_type: e.target.value as PageRecord["page_type"] }))}>
              <option value="studio">Studio</option><option value="company">Company</option><option value="event_organizer">Event organiser</option><option value="church_ngo">Church / NGO</option><option value="school">School</option><option value="other">Other</option>
            </select></div>
            <div className="space-y-1 sm:col-span-2"><Label htmlFor="edit-page-description">Description</Label><Textarea id="edit-page-description" maxLength={2000} value={form.description} onChange={(e) => setForm((v) => ({ ...v, description: e.target.value }))} /></div>
            {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
            <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? "Saving Page…" : "Save Page details"}</Button><p className="mt-2 text-xs text-muted-foreground">Verification status is controlled by the existing review workflow and cannot be self-assigned here.</p></div>
          </form>
        </div>}
        {!loading && !page && unlinkedPages.length > 0 && canCreate && <div className="space-y-3">
          <p className="text-sm text-muted-foreground">You already own a canonical Page. Connect it to this Studio account instead of creating a duplicate.</p>
          {unlinkedPages.map((candidate) => <div key={candidate.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
            <div><p className="font-medium">{candidate.display_name}</p><p className="text-xs text-muted-foreground">@{candidate.handle}</p></div>
            <Button size="sm" disabled={saving} onClick={() => void connectPage(candidate)}><Link2 className="mr-2 h-4 w-4" />Connect Page</Button>
          </div>)}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>}
        {!loading && !loadFailed && !page && !canCreate && <p role="status" className="text-sm text-muted-foreground">The linked Studio account owner must create or connect the canonical Page. Your existing Page roles continue to control access to any Page already connected.</p>}
        {!loading && !loadFailed && !page && unlinkedPages.length === 0 && canCreate && <form className="grid gap-3 sm:grid-cols-2" onSubmit={createPage}>
          <div className="space-y-1"><Label htmlFor="canonical-page-name">Page name</Label><Input id="canonical-page-name" required maxLength={160} value={form.display_name} onChange={(e) => setForm((v) => ({ ...v, display_name: e.target.value }))} placeholder="Your organisation or creator name" /></div>
          <div className="space-y-1"><Label htmlFor="canonical-page-handle">Public handle</Label><Input id="canonical-page-handle" required maxLength={80} value={form.handle} onChange={(e) => setForm((v) => ({ ...v, handle: e.target.value }))} placeholder="your-page" autoCapitalize="none" /></div>
          <div className="space-y-1"><Label htmlFor="canonical-page-type">Page type</Label><select id="canonical-page-type" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.page_type} onChange={(e) => setForm((v) => ({ ...v, page_type: e.target.value as PageRecord["page_type"] }))}>
            <option value="studio">Studio</option><option value="company">Company</option><option value="event_organizer">Event organiser</option><option value="church_ngo">Church / NGO</option><option value="school">School</option><option value="other">Other</option>
          </select></div>
          <div className="space-y-1 sm:col-span-2"><Label htmlFor="canonical-page-description">Description</Label><Textarea id="canonical-page-description" maxLength={2000} value={form.description} onChange={(e) => setForm((v) => ({ ...v, description: e.target.value }))} placeholder="Tell viewers what this Page represents." /></div>
          {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
          <div className="sm:col-span-2"><Button type="submit" disabled={saving || !user?.id}>{saving ? "Creating Page…" : "Create canonical Page"}</Button><p className="mt-2 text-xs text-muted-foreground">The database creates the initial owner membership automatically. Verification is not granted by Page creation.</p></div>
        </form>}
      </CardContent>
    </Card>
    <MyPageInvitations client={db} />
    {page && <>
      <PageTeamPanel client={db} pageId={page.id} />
      <PageStorefrontEditor client={db} pageId={page.id} />
    </>}
    </>
  );
}
