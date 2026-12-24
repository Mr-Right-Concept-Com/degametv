import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Clapperboard, Radio, CalendarDays, Building2, Compass, Ticket, UserRound, Sparkles, Bell, Check, Loader2 } from "lucide-react";
import { Link } from "@/lib/routing/router-compat";
import { useAuth } from "@/hooks/useAuth";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useBranding } from "@/components/branding/BrandingProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  ACCOUNT_INTERESTS,
  DEFAULT_ACCOUNT_PREFERENCES,
  mergeAccountPreferences,
  parseAccountPreferences,
  type AccountPreferences,
} from "@/lib/account-preferences";

type Preferences = AccountPreferences;
const INTERESTS = ACCOUNT_INTERESTS;
const DEFAULTS: Preferences = DEFAULT_ACCOUNT_PREFERENCES;
const PATHS = [
  { title: "Watch", description: "Discover films, premieres and live experiences. Follow creators and keep your tickets together.", detail: "Viewer", icon: Compass, href: "/cinema", action: "Explore cinema" },
  { title: "Make films", description: "Develop films and series, submit projects and build your creative catalogue.", detail: "Creator", icon: Clapperboard, href: "/creator/onboarding?path=filmmaker", action: "Start creating" },
  { title: "Broadcast live", description: "Prepare a channel and work toward your first broadcast.", detail: "Broadcaster", icon: Radio, href: "/creator/onboarding?path=broadcaster", action: "Set up broadcasting" },
  { title: "Host events", description: "Bring audiences together around premieres, screenings and live events.", detail: "Creator", icon: CalendarDays, href: "/creator/onboarding?path=events", action: "Start organizing" },
  { title: "Build an organization", description: "Establish a production company or media organization and grow with a team.", detail: "Organization", icon: Building2, href: "/creator/onboarding?path=organization", action: "Set up an organization" },
];
const storageKey = (userId?: string) => "degame:first-session:v1:" + (userId || "guest");

export default function Start() {
  const { platformName } = useBranding();
  usePageTitle("Your " + platformName);
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState<Preferences>(DEFAULTS);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [loaded, setLoaded] = useState(false);
  const firstName = String(user?.user_metadata?.full_name ?? "").trim().split(/\s+/)[0];

  useEffect(() => {
    setLoaded(false);
    try {
      const saved = localStorage.getItem(storageKey(user?.id));
      const localPreferences = saved ? parseAccountPreferences(JSON.parse(saved)) : null;
      const accountPreferences = parseAccountPreferences(user?.user_metadata?.degame_preferences);
      const parsed = mergeAccountPreferences(accountPreferences, localPreferences);
      const next = {
        ...parsed,
        displayName: parsed.displayName || String(user?.user_metadata?.full_name ?? ""),
      };
      setPrefs(next);
      setStep(next.completed ? 2 : next.displayName || next.interests.length ? 1 : 0);
    } catch {
      setPrefs({ ...DEFAULTS, displayName: String(user?.user_metadata?.full_name ?? "") });
      setStep(0);
    } finally { setLoaded(true); }
  }, [user?.id, user?.user_metadata?.degame_preferences, user?.user_metadata?.full_name]);

  const persist = (next: Preferences) => {
    setPrefs(next);
    try { localStorage.setItem(storageKey(user?.id), JSON.stringify(next)); }
    catch { setNotice("Your browser could not save this session locally. You can still continue."); }
  };
  const toggleInterest = (interest: string) => {
    const interests = prefs.interests.includes(interest) ? prefs.interests.filter(v => v !== interest) : [...prefs.interests, interest];
    persist({ ...prefs, interests });
  };
  const saveProfile = async () => {
    const displayName = prefs.displayName.trim();
    if (!displayName) { setNotice("Add a display name to continue."); setStep(0); return; }
    setSaving(true); setNotice("");
    const next = { ...prefs, displayName, handle: prefs.handle.trim(), completed: true };
    try {
      localStorage.setItem(storageKey(user?.id), JSON.stringify(next));
      if (user?.id) {
        const { error: preferencesError } = await supabase.auth.updateUser({
          data: { degame_preferences: next },
        });
        if (preferencesError) throw preferencesError;

        const { data: profile, error: profileError } = await supabase.from("profiles")
          .update({ display_name: displayName, full_name: displayName })
          .eq("user_id", user.id)
          .select("user_id")
          .maybeSingle();
        if (profileError || !profile) {
          setPrefs(next);
          setStep(2);
          setNotice("Your interests and notification choices were saved to your account, but your profile name could not be synced. You can update it from My account.");
          return;
        }
      }
      setPrefs(next); setStep(2);
      setNotice(user?.id
        ? "Your profile and discovery preferences are saved to your DeGame account. Notification delivery remains subject to the channels and subscriptions enabled for your account."
        : "Your choices are saved on this device. Sign in to sync them across your DeGame account.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Your preferences could not be synced. Your local progress is preserved.");
    } finally { setSaving(false); }
  };

  const progress = useMemo(() => Math.min(100, Math.round(((step + 1) / 3) * 100)), [step]);
  if (!loaded) return <main className="grid min-h-screen place-items-center"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading onboarding" /></main>;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60"><div className="container mx-auto flex items-center justify-between px-5 py-5">
        <Link to="/" className="text-xl font-bold tracking-tight">{platformName}</Link>
        <Button asChild variant="ghost" size="sm"><Link to="/dashboard">My account <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
      </div></header>
      <div className="container mx-auto max-w-6xl px-5 py-10 sm:py-14">
        <div className="max-w-3xl">
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-primary"><Sparkles className="h-4 w-4" /> One identity. Every possibility.</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{firstName ? `Welcome to ${platformName}, ${firstName}.` : `Welcome to ${platformName}.`}</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">One DeGame identity follows you across Viewer, Creator, Broadcaster and Organization experiences. You never need a second account; elevated capabilities are granted only through the platform's authorization and review process.</p>
        </div>
        <section className="mt-8 rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between text-sm"><span className="font-medium">First-session setup</span><span className="text-muted-foreground">Step {step + 1} of 3</span></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: progress + "%" }} /></div>
          {step === 0 && <div className="mt-6 max-w-xl space-y-4">
            <div><h2 className="text-xl font-semibold">How should people know you?</h2><p className="text-sm text-muted-foreground">Choose a public display name and an optional preferred handle. Availability is not checked until the canonical profile service is connected.</p></div>
            <div className="space-y-2"><Label htmlFor="displayName">Display name</Label><Input id="displayName" maxLength={80} value={prefs.displayName} onChange={e => persist({ ...prefs, displayName: e.target.value })} placeholder="Your name" /></div>
            <div className="space-y-2"><Label htmlFor="handle">Preferred handle (optional)</Label><Input id="handle" maxLength={30} value={prefs.handle} onChange={e => persist({ ...prefs, handle: e.target.value.replace(/^@/, "").replace(/[^a-zA-Z0-9_.]/g, "").toLowerCase() })} placeholder="yourhandle" /><p className="text-xs text-muted-foreground">Saved as a preference only; this does not reserve a public username.</p></div>
            <Button onClick={() => { if (!prefs.displayName.trim()) { setNotice("Enter a display name first."); return; } setStep(1); setNotice(""); }}>Continue <ArrowRight className="ml-2 h-4 w-4" /></Button>
          </div>}
          {step === 1 && <div className="mt-6 space-y-5">
            <div><h2 className="text-xl font-semibold">What do you want to discover?</h2><p className="text-sm text-muted-foreground">Choose interests to shape your first-session experience. You can change these later.</p></div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{INTERESTS.map(item => <button type="button" key={item} aria-pressed={prefs.interests.includes(item)} onClick={() => toggleInterest(item)} className={`flex items-center justify-between rounded-xl border p-3 text-left text-sm ${prefs.interests.includes(item) ? "border-primary bg-primary/10" : "hover:border-primary/50"}`}>{item}{prefs.interests.includes(item) && <Check className="h-4 w-4 text-primary" />}</button>)}</div>
            <div className="rounded-xl border p-4"><div className="mb-3 flex items-center gap-2"><Bell className="h-4 w-4" /><h3 className="font-medium">Notification preferences</h3></div>
              {([{ key: "product", label: "Product and account updates" }, { key: "creator", label: "Updates from creators I follow" }, { key: "event", label: "Events, premieres and ticket reminders" }] as const).map(item => <label key={item.key} className="flex items-center gap-3 py-2 text-sm"><input type="checkbox" checked={prefs.notifications[item.key]} onChange={e => persist({ ...prefs, notifications: { ...prefs.notifications, [item.key]: e.target.checked } })} />{item.label}</label>)}
              <p className="mt-2 text-xs text-muted-foreground">These choices are saved to your DeGame account when you are signed in. They do not independently subscribe you to push or email delivery.</p>
            </div>
            <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setStep(0)}>Back</Button><Button onClick={() => void saveProfile()} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Save and continue</Button></div>
          </div>}
          {step === 2 && <div className="mt-6 space-y-4"><div><h2 className="text-xl font-semibold">You're ready to explore</h2><p className="text-sm text-muted-foreground">Your identity stays the same as your participation grows. Creator, broadcast and organization permissions remain subject to server-side approval and membership.</p></div>
            <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl border p-4"><UserRound className="mb-2 h-5 w-5 text-primary" /><p className="font-medium">Viewer</p><p className="text-xs text-muted-foreground">Discover, follow, watch and manage tickets.</p></div><div className="rounded-xl border p-4"><Radio className="mb-2 h-5 w-5 text-primary" /><p className="font-medium">Creator / Broadcaster</p><p className="text-xs text-muted-foreground">Apply for publishing and live capabilities.</p></div><div className="rounded-xl border p-4"><Building2 className="mb-2 h-5 w-5 text-primary" /><p className="font-medium">Organization</p><p className="text-xs text-muted-foreground">Join or manage a Page with scoped membership.</p></div></div>
            <Button asChild><Link to="/cinema">Explore DeGame <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
            <Button variant="ghost" onClick={() => { setStep(0); persist({ ...prefs, completed: false }); }}>Edit my preferences</Button>
          </div>}
          {notice && <p role="status" className="mt-4 rounded-lg border p-3 text-sm text-muted-foreground">{notice}</p>}
        </section>
        <section className="mt-8"><h2 className="mb-4 text-xl font-semibold">Choose where to go next</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Choose how to use DeGame">
          {PATHS.map(({ title, description, detail, icon: Icon, href, action }) => <article key={title} className="flex min-h-[220px] flex-col rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between"><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{detail}</span><Icon className="h-5 w-5 text-primary" aria-hidden="true" /></div>
            <h3 className="text-xl font-semibold">{title}</h3><p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{description}</p>
            <Button asChild className="mt-6 w-full" variant={title === "Watch" ? "default" : "outline"}><Link to={href}>{action}<ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
          </article>)}
        </div></section>
        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-border/70 bg-muted/30 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3"><UserRound className="mt-1 h-5 w-5 text-muted-foreground" /><div><p className="font-medium">Just here to enjoy DeGame?</p><p className="text-sm text-muted-foreground">That's a complete way to belong. No creator application is needed to watch, explore or manage your tickets.</p></div></div>
          <Button asChild variant="ghost"><Link to="/dashboard"><Ticket className="mr-2 h-4 w-4" /> My tickets and account</Link></Button>
        </div>
      </div>
    </main>
  );
}
