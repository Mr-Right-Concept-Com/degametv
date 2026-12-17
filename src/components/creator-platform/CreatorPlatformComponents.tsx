import type { ReactNode } from "react";
import type {
  AchievementTier, BadgeAssignment, BadgeCategory, CreatorProgression,
  LedgerBackedReferralEarning, PublicPageIdentity, TrackProgress, VirtualPlaque,
} from "@/domains/creator-platform/contracts";

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="rounded-lg border border-border bg-card/50 p-5" role="status">
    <h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm text-muted-foreground">{detail}</p>
  </div>;
}

const categoryLabel: Record<BadgeCategory, string> = { trust: "Trust", paid: "Paid", merit: "Merit" };
const categoryStyle: Record<BadgeCategory, string> = {
  trust: "border-emerald-500/40 text-emerald-600",
  paid: "border-amber-500/40 text-amber-600",
  merit: "border-primary/40 text-primary",
};

export function BadgePill({ assignment }: { assignment: BadgeAssignment }) {
  const { badge } = assignment;
  return <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${categoryStyle[badge.category]}`}
    title={badge.explanation} data-badge-category={badge.category}>
    <span>{badge.label}</span><span className="opacity-70">{categoryLabel[badge.category]}</span>
  </span>;
}

export function BadgeList({ assignments, unavailableReason }: {
  assignments?: readonly BadgeAssignment[] | null; unavailableReason?: string;
}) {
  if (unavailableReason) return <EmptyState title="Badges unavailable" detail={unavailableReason} />;
  if (!assignments?.length) return <EmptyState title="No badges to display" detail="No badge assignments have been returned by the connected service." />;
  return <div className="flex flex-wrap gap-2" aria-label="Badges">{assignments.map((item) =>
    <BadgePill key={item.badge.id} assignment={item} />)}</div>;
}

export function BadgeExplanationPanel({ assignment, children }: { assignment?: BadgeAssignment | null; children?: ReactNode }) {
  if (!assignment) return <EmptyState title="Badge details unavailable" detail="Select an available badge to see its qualification and meaning." />;
  return <section className="rounded-lg border border-border p-4">
    <div className="flex flex-wrap items-center gap-2"><BadgePill assignment={assignment} /></div>
    <p className="mt-3 text-sm text-muted-foreground">{assignment.badge.explanation}</p>
    {assignment.awardedAt && <p className="mt-2 text-xs text-muted-foreground">Awarded {new Date(assignment.awardedAt).toLocaleDateString()}</p>}
    {children}
  </section>;
}

export function PageHeader({ page, action }: { page: PublicPageIdentity; action?: ReactNode }) {
  const verification = page.verification === "verified" ? "Verified" :
    page.verification === "pending" ? "Verification pending" :
    page.verification === "suspended" ? "Page suspended" : "Not verified";
  return <header className="overflow-hidden rounded-xl border border-border bg-card">
    {page.coverUrl && <img src={page.coverUrl} alt="" className="h-32 w-full object-cover sm:h-48" />}
    <div className="flex flex-wrap items-center gap-4 p-5">
      {page.logoUrl ? <img src={page.logoUrl} alt="" className="h-16 w-16 rounded-xl object-cover" /> :
        <div aria-hidden="true" className="h-16 w-16 rounded-xl bg-muted" />}
      <div className="min-w-0 flex-1"><h1 className="text-2xl font-bold">{page.displayName}</h1>
        <p className="text-sm text-muted-foreground">@{page.handle} · {page.pageType.replaceAll("_", " ")}</p>
        <p className="mt-1 text-xs text-muted-foreground">{verification}</p></div>
      {action}
    </div>
    {page.description && <p className="px-5 pb-5 text-sm text-muted-foreground">{page.description}</p>}
  </header>;
}

export function PageSubPageSwitcher({ pages, activeHandle }: { pages: PublicPageIdentity["publicSubPages"]; activeHandle: string }) {
  if (!pages?.length) return null;
  return <nav aria-label="Page sections" className="flex gap-2 overflow-x-auto border-b border-border py-2">
    {pages.map((page) => <a key={page.id} href={`/page/${page.handle}`}
      aria-current={page.handle === activeHandle ? "page" : undefined}
      className="whitespace-nowrap rounded-md px-3 py-2 text-sm hover:bg-muted">{page.displayName}</a>)}
  </nav>;
}

const tracks: TrackProgress["track"][] = ["audience", "tickets", "live", "watch"];
const tiers: AchievementTier[] = ["bronze", "silver", "gold", "diamond"];
export function FourTrackProgressCard({ progress, unavailableReason }: {
  progress?: readonly TrackProgress[] | null; unavailableReason?: string;
}) {
  if (unavailableReason) return <EmptyState title="Achievement progress unavailable" detail={unavailableReason} />;
  if (!progress?.length) return <EmptyState title="No achievement progress" detail="Progress appears when authoritative track data is available." />;
  const byTrack = new Map(progress.map((item) => [item.track, item]));
  return <section className="grid gap-3 sm:grid-cols-2" aria-label="Achievement progress">
    {tracks.map((track) => {
      const item = byTrack.get(track);
      return <article key={track} className="rounded-lg border border-border p-4">
        <div className="flex items-center justify-between gap-2"><h3 className="font-semibold capitalize">{track}</h3>
          <span className="text-xs capitalize text-muted-foreground">{item?.tier ?? "Not awarded"}</span></div>
        {item ? <><div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, item.progressPercent))}%` }} /></div>
          <p className="mt-2 text-xs text-muted-foreground">{item.currentValue.toLocaleString()} {item.nextThreshold != null ? `/ ${item.nextThreshold.toLocaleString()}` : "recorded"} · updated {new Date(item.asOf).toLocaleDateString()}</p></> :
          <p className="mt-3 text-sm text-muted-foreground">No server progress returned for this track.</p>}
        <div className="mt-3 flex flex-wrap gap-1">{tiers.map((tier) => <span key={tier} className={`rounded px-2 py-1 text-[10px] uppercase ${item?.tier === tier ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{tier}</span>)}</div>
      </article>;
    })}
  </section>;
}

export function PlaqueGallery({ plaques, unavailableReason }: { plaques?: readonly VirtualPlaque[] | null; unavailableReason?: string }) {
  if (unavailableReason) return <EmptyState title="Plaque gallery unavailable" detail={unavailableReason} />;
  if (!plaques?.length) return <EmptyState title="No plaques awarded" detail="Virtual plaques appear here after server-authorized award issuance." />;
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{plaques.map((plaque) =>
    <article key={plaque.id} className="rounded-xl border border-border p-4">
      <p className="text-xs uppercase text-muted-foreground">{plaque.track} · {plaque.tier}</p>
      <h3 className="mt-2 font-semibold">{plaque.title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">Awarded {new Date(plaque.awardedAt).toLocaleDateString()}</p>
      {plaque.publicUrl && <a className="mt-3 inline-block text-sm underline" href={plaque.publicUrl}>View achievement</a>}
    </article>)}</div>;
}

export function CreatorProgressionCard({ progression, unavailableReason }: { progression?: CreatorProgression | null; unavailableReason?: string }) {
  if (unavailableReason) return <EmptyState title="Creator progression unavailable" detail={unavailableReason} />;
  if (!progression) return <EmptyState title="Progression not available" detail="No progression record has been returned by the connected service." />;
  const levels = ["creator", "affiliate", "partner"] as const;
  return <section className="rounded-xl border border-border p-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Creator progression</h3>
      <span className="rounded-full bg-muted px-3 py-1 text-xs capitalize">{progression.current}</span></div>
    <div className="mt-4 grid grid-cols-3 gap-2">{levels.map((level) => <div key={level} className={`rounded-lg p-3 text-center text-sm capitalize ${level === progression.current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{level}</div>)}</div>
    <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, progression.progressPercent))}%` }} /></div>
    <p className="mt-2 text-sm text-muted-foreground">{progression.qualificationSummary}</p>
  </section>;
}

export function ReferralLinkCard({ url, promoCode, unavailableReason }: { url?: string; promoCode?: string; unavailableReason?: string }) {
  if (unavailableReason) return <EmptyState title="Referral link unavailable" detail={unavailableReason} />;
  if (!url || !promoCode) return <EmptyState title="No referral link" detail="A referral link is shown only after the referral service issues one." />;
  return <section className="rounded-xl border border-border p-5"><h3 className="font-semibold">Your referral link</h3>
    <p className="mt-2 break-all text-sm text-muted-foreground">{url}</p><p className="mt-2 text-sm">Promo code: <strong>{promoCode}</strong></p>
    <button type="button" className="mt-3 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
      onClick={() => void navigator.clipboard?.writeText(url)}>Copy link</button></section>;
}

export function ReferralEarningsList({ earnings, unavailableReason }: { earnings?: readonly LedgerBackedReferralEarning[] | null; unavailableReason?: string }) {
  if (unavailableReason) return <EmptyState title="Referral earnings unavailable" detail={unavailableReason} />;
  if (!earnings?.length) return <EmptyState title="No referral ledger entries" detail="Earnings will appear only when attributed transactions are posted to the existing wallet ledger." />;
  return <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full text-left text-sm">
    <thead className="bg-muted/60"><tr><th className="p-3">Date</th><th className="p-3">Amount</th><th className="p-3">Status</th></tr></thead>
    <tbody>{earnings.map((entry) => <tr key={entry.ledgerEntryId} className="border-t border-border">
      <td className="p-3">{new Date(entry.occurredAt).toLocaleDateString()}</td>
      <td className="p-3">{(entry.amountMinor / 100).toFixed(2)} {entry.currency}</td>
      <td className="p-3 capitalize">{entry.state}</td></tr>)}</tbody></table>
    <p className="p-3 text-xs text-muted-foreground">Ledger source: existing wallet_ledger. This view does not calculate or store a separate balance.</p></div>;
}
