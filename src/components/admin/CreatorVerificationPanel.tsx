import { useCallback, useEffect, useState } from "react";
import { invokeFn } from "@/lib/invokeFn";
import { toast } from "sonner";

type Case = {
  id: string;
  user_id: string;
  entity_type: string;
  status: string;
  country_code: string;
  submitted_at: string | null;
  appeal_reason: string | null;
  requirements_snapshot: Record<string, unknown>;
};

const QUEUE_STATUSES = ["SUBMITTED", "UNDER_REVIEW", "APPEAL_PENDING", "REJECTED", "SUSPENDED"];

export function CreatorVerificationPanel() {
  const [rows, setRows] = useState<Case[]>([]);
  const [status, setStatus] = useState("SUBMITTED");
  const [reason, setReason] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await invokeFn<{ cases: Case[] }>("admin-creator-verification", { action: "list", status });
      if (!result.ok) throw new Error(result.error ?? "Verification queue unavailable");
      setRows(result.data?.cases ?? []);
    } catch (error) {
      console.error("admin_creator_verification_queue_failed", error);
      setRows([]);
      setLoadError(error instanceof Error ? error.message : "Verification queue unavailable");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => { void load(); }, [load]);

  async function decide(row: Case, action: string, decision?: "approve" | "reject") {
    const decisionReason = reason[row.id]?.trim();
    if (["suspend", "reject", "resolve_appeal"].includes(action)) {
      const label = action === "suspend" ? "suspend this creator" : action === "reject" ? "reject this verification" : "record this appeal decision";
      if (!window.confirm(`Confirm you want to ${label}? This action is recorded in the verification audit trail.`)) return;
    }
    if (!decisionReason || decisionReason.length < 3) {
      toast.error("Enter a decision reason before recording this action.");
      return;
    }
    setBusy(row.id);
    try {
      const result = await invokeFn("admin-creator-verification", {
        caseId: row.id,
        action,
        reason: decisionReason,
        decision,
      });
      if (!result.ok) throw new Error(result.error ?? "Decision failed");
      toast.success("Verification case updated.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Decision failed");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Creator verification & appeals</h2>
          <p className="text-sm text-muted-foreground">God Mode review queue. Verify provider evidence before approving.</p>
        </div>
        <select className="rounded-md border bg-background px-3 py-2" value={status} onChange={event => setStatus(event.target.value)} aria-label="Verification queue status">
          {QUEUE_STATUSES.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </div>

      {loadError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <p className="text-destructive">The verification queue could not be loaded: {loadError}</p>
          <button type="button" onClick={() => void load()} disabled={loading} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50">Retry</button>
        </div>
      )}

      {loading ? (
        <p className="rounded-lg border p-6 text-sm text-muted-foreground" role="status">Loading verification cases…</p>
      ) : loadError ? null : rows.length === 0 ? (
        <p className="rounded-lg border p-6 text-sm text-muted-foreground">No cases in this queue.</p>
      ) : rows.map(row => (
        <article key={row.id} className="space-y-3 rounded-xl border p-4">
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <h3 className="font-semibold">{row.entity_type} · {row.country_code}</h3>
              <p className="text-xs text-muted-foreground">Case {row.id} · User {row.user_id}</p>
            </div>
            <span className="rounded-full bg-muted px-3 py-1 text-xs">{row.status}</span>
          </div>
          {row.appeal_reason && <div className="rounded-lg bg-muted p-3 text-sm"><strong>Appeal:</strong> {row.appeal_reason}</div>}
          <p className="text-xs text-muted-foreground">Submitted {row.submitted_at ? new Date(row.submitted_at).toLocaleString() : "—"}</p>
          <textarea
            className="w-full rounded-md border bg-background p-3 text-sm"
            rows={2}
            placeholder="Decision reason (required)"
            aria-label={`Decision reason for case ${row.id}`}
            value={reason[row.id] ?? ""}
            onChange={event => setReason(current => ({ ...current, [row.id]: event.target.value }))}
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!!busy} onClick={() => void decide(row, "approve")} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50">Approve</button>
            <button type="button" disabled={!!busy} onClick={() => void decide(row, "reject")} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50">Reject</button>
            <button type="button" disabled={!!busy} onClick={() => void decide(row, "request_information")} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50">Request information</button>
            <button type="button" disabled={!!busy} onClick={() => void decide(row, "suspend")} className="rounded-md border border-destructive px-3 py-2 text-sm text-destructive disabled:opacity-50">Suspend</button>
            {row.status === "APPEAL_PENDING" && <>
              <button type="button" disabled={!!busy} onClick={() => void decide(row, "resolve_appeal", "approve")} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50">Uphold appeal</button>
              <button type="button" disabled={!!busy} onClick={() => void decide(row, "resolve_appeal", "reject")} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50">Dismiss appeal</button>
            </>}
          </div>
        </article>
      ))}
    </section>
  );
}
