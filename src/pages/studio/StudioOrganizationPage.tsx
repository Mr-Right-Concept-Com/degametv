import { useCallback, useEffect, useState } from "react";
import { Link } from "@/lib/routing/router-compat";
import { StudioLayout } from "@/components/studio/StudioLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { invokeFn } from "@/lib/invokeFn";
import { usePageTitle } from "@/hooks/usePageTitle";
import { pendingOrganizationPageBinding } from "@/domains/creator-platform/contracts";
import { Building2, Users, ShieldCheck, Wallet, Film, ArrowRight, Loader2, CircleAlert } from "lucide-react";

type StudioAccount = {
  id: string; user_id: string; company_name: string | null; tier: string;
  status: string; seats: number; base_currency: string | null; entity_type: string;
  verification_status: string; role: string | null; isOwner: boolean;
};
type TeamMember = { id: string; user_id: string; role: string; accepted_at: string | null };

export default function StudioOrganizationPage() {
  usePageTitle("Organization Page");
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<StudioAccount[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [teamError, setTeamError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user?.id) { setLoading(false); return; }
    setLoading(true); setError("");
    const result = await invokeFn<{ studios: StudioAccount[] }>("creator-onboarding", { action: "list_my_studios" });
    if (!result.ok) {
      setError(result.error ?? "Organization access could not be loaded.");
      setAccounts([]); setMembers([]); setTeamError(""); setLoading(false); return;
    }
    const rows = result.data?.studios ?? [];
    setAccounts(rows);
    const preferred = rows.find(row => row.id === selectedId) ?? rows.find(row => row.isOwner) ?? rows[0];
    setSelectedId(preferred?.id ?? "");
    if (preferred?.id && (preferred.isOwner || ["OWNER", "ADMIN"].includes(preferred.role ?? ""))) {
      const team = await invokeFn<{ members: TeamMember[] }>("creator-onboarding", { action: "list_team", studioAccountId: preferred.id });
      if (team.ok) { setMembers(team.data?.members ?? []); setTeamError(""); }
      else { setMembers([]); setTeamError(team.error ?? "Team membership could not be loaded."); }
    } else { setMembers([]); setTeamError(""); }
    setLoading(false);
  }, [user?.id, selectedId]);

  useEffect(() => { void load(); }, [load]);
  const account = accounts.find(row => row.id === selectedId) ?? accounts[0];
  const pageBinding = pendingOrganizationPageBinding(account?.id ?? null);
  const verified = account?.verification_status?.toLowerCase() === "verified" || account?.verification_status?.toLowerCase() === "approved";
  const canManageTeam = Boolean(account?.isOwner || ["OWNER", "ADMIN"].includes(account?.role ?? ""));

  return <StudioLayout title="Organization workspace" description="Manage your organization through your existing verified Studio account.">
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-sm font-medium text-primary">Organization identity</p><h2 className="mt-1 text-2xl font-bold">Your Page workspace</h2><p className="mt-1 max-w-2xl text-sm text-muted-foreground">This first implementation connects the organization workspace to DeGame's existing Studio account, verification and team services. It does not create a second identity or wallet.</p></div>
        <Button asChild variant="outline"><Link to="/studio">Back to Creator Studio</Link></Button>
      </div>

      {loading ? <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin"/>Loading organization access…</div> :
      error ? <Card><CardContent className="flex items-start gap-3 p-5"><CircleAlert className="mt-0.5 h-5 w-5 text-destructive"/><div><p className="font-medium">Could not load your organization</p><p className="mt-1 text-sm text-muted-foreground">{error}</p><Button className="mt-3" size="sm" onClick={() => void load()}>Try again</Button></div></CardContent></Card> :
      !account ? <Card><CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5"/>No organization account yet</CardTitle><CardDescription>Organization Pages currently build on the approved Studio account and its verification record.</CardDescription></CardHeader><CardContent className="space-y-3"><p className="text-sm text-muted-foreground">Start with the existing Creator / Studio application. Once approved, this workspace will recognize the organization without creating duplicate authentication, team or financial records.</p><Button asChild><Link to="/creator/onboarding">Apply for a Studio account<ArrowRight className="ml-2 h-4 w-4"/></Link></Button></CardContent></Card> :
      <>
        {accounts.length > 1 && <div className="flex flex-wrap gap-2" aria-label="Select organization">{accounts.map(row=><Button key={row.id} size="sm" variant={row.id===account.id?"default":"outline"} onClick={()=>setSelectedId(row.id)}>{row.company_name || row.entity_type}</Button>)}</div>}
        <Card className="overflow-hidden">
          <div className="h-2 bg-primary"/>
          <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Building2 className="h-8 w-8"/></div>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-xl font-bold">{account.company_name || "Organization name not configured"}</h3><Badge variant={verified?"default":"secondary"}>{verified?"Verified":"Verification "+(account.verification_status || "pending")}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{account.entity_type.replaceAll("_"," ")} · {account.base_currency || "Base currency pending"} · {account.role || (account.isOwner?"OWNER":"Member")}</p><p className="mt-2 text-xs text-muted-foreground">Studio account {account.id}</p></div>
            <Badge variant={account.status==="approved"?"default":"outline"}>{account.status}</Badge>
          </CardContent>
        </Card>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[{label:"Verification",value:verified?"Verified":"Not verified",icon:ShieldCheck,href:"/studio/profile",detail:"Existing creator verification"},{label:"Team access",value:teamError?"Unavailable":(canManageTeam?String(members.length)+" members":(account.role || "Member")),icon:Users,href:"/studio/team",detail:teamError?"Membership count unavailable":(canManageTeam?"Existing Studio memberships":"Your assigned Studio role")},{label:"Financial records",value:account.base_currency||"Not configured",icon:Wallet,href:"/studio/earnings",detail:"Shared creator ledger and payout flow"},{label:"Catalogue",value:"Manage titles",icon:Film,href:"/studio/movies",detail:"Existing organization content"}].map(item=><Card key={item.label}><CardContent className="p-5"><item.icon className="mb-3 h-5 w-5 text-primary"/><p className="text-lg font-semibold">{item.value}</p><p className="text-sm font-medium">{item.label}</p><p className="mt-1 text-xs text-muted-foreground">{item.detail}</p><Button asChild variant="ghost" size="sm" className="mt-3 -ml-3"><Link to={item.href}>Open <ArrowRight className="ml-1 h-3.5 w-3.5"/></Link></Button></CardContent></Card>)}
        </div>
        {teamError && <p role="status" className="text-sm text-muted-foreground">{teamError} Open Team & Promotion to review your available access.</p>}
        <Card><CardHeader><CardTitle>Organization Page capabilities</CardTitle><CardDescription>Connected foundations versus capabilities awaiting a reconciled Page backend contract.</CardDescription></CardHeader><CardContent className="space-y-3"><p role="status" className="rounded-lg border p-3 text-sm text-muted-foreground">{pageBinding.page.status === "pending" ? pageBinding.page.reason : "Canonical Page identity connected."}</p><div className="grid gap-3 sm:grid-cols-2">
          {[["Identity and verification","Uses the existing Studio account and verification status",true],["Team access","Uses existing authenticated Studio memberships and role controls",true],["Catalogue and earnings","Links to existing content and financial services",true],["Public handle and storefront","Requires a canonical Page identity and public-read contract",false],["Sub-Pages and follower graph","Requires Page relationship and follow contracts",false],["Page ownership transfer and claim","Requires dedicated audited ownership workflow",false],["Organization-scoped payouts","Requires ledger ownership-scope contract; no second wallet",false],["Page badge and achievement gallery","Connects after the shared achievement registry is implemented",false]].map(([label,detail,ready])=><div key={String(label)} className="flex gap-3 rounded-xl border p-3"><span className={ready?"text-primary":"text-muted-foreground"}>{ready?"✓":"○"}</span><div><p className="text-sm font-medium">{String(label)}</p><p className="mt-1 text-xs text-muted-foreground">{String(detail)}</p></div></div>)}
        </div></CardContent></Card>
      </>}
    </div>
  </StudioLayout>;
}
