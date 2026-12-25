import type { ReactNode } from "react";

export const ONBOARDING_STEPS = [
  "Welcome to Creator Studio",
  "Creator Type",
  "Identity & Profile",
  "Page & Branding",
  "Content & Distribution",
  "Monetization Eligibility",
  "Verification",
  "Workspace & Page Preview",
  "Enter Creator Studio",
] as const;

export type PageVerificationStatus = "unverified" | "pending" | "verified";

type Props = {
  currentStep: number;
  children: ReactNode;
  isSaving?: boolean;
  lastSavedAt?: Date | null;
  verificationStatus?: PageVerificationStatus;
  onBack?: () => void;
  onContinue: () => void;
  onSkip?: () => void;
  onSkipVerification?: () => void;
  continueLabel?: string;
  canGoBack?: boolean;
};

const badgeLabels: Record<PageVerificationStatus, string> = {
  unverified: "Unverified",
  pending: "Pending Verification",
  verified: "Verified",
};

export function OnboardingStepShell({
  currentStep, children, isSaving = false, lastSavedAt,
  verificationStatus = "unverified", onBack, onContinue, onSkip,
  onSkipVerification, continueLabel = "Save & Continue", canGoBack = true,
}: Props) {
  const step = Math.min(9, Math.max(1, currentStep));
  const isVerification = step === 7;
  const isPreview = step === 8;
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 text-foreground">
      <header className="mb-8">
        <p className="text-sm font-medium text-muted-foreground">User → Creator → Page / Organization Page</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">Creator Studio onboarding</h1>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {isSaving ? "Saving..." : lastSavedAt ? "Saved" : "Not saved yet"}
          </span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={1} aria-valuemax={9} aria-valuenow={step} aria-label="Onboarding progress">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(step / 9) * 100}%` }} />
        </div>
        <nav className="mt-3 grid grid-cols-9 gap-1" aria-label="Onboarding steps">
          {ONBOARDING_STEPS.map((label, index) => (
            <span key={label} title={label} className={`h-1.5 rounded-full ${index + 1 <= step ? "bg-primary" : "bg-muted"}`} />
          ))}
        </nav>
        <p className="mt-2 text-xs text-muted-foreground">Step {step} of 9 · {ONBOARDING_STEPS[step - 1]}</p>
      </header>

      {isVerification && (
        <aside className="mb-5 rounded-lg border p-4">
          <p className="font-medium">Optional Page Verification</p>
          <p className="mt-1 text-sm text-muted-foreground">Like LinkedIn, eligible Pages can request a grey verified badge. Verification is optional and does not prevent you from completing onboarding. You can verify later from your Page settings.</p>
          {onSkipVerification && <button type="button" onClick={onSkipVerification} className="mt-3 text-sm font-medium underline underline-offset-4">Skip for now — verify later from your Page settings</button>}
        </aside>
      )}

      {isPreview && (
        <aside className="mb-5 rounded-lg border p-4">
          <p className="font-medium">Page verification status</p>
          <span className="mt-2 inline-flex rounded-full border px-3 py-1 text-sm text-muted-foreground">{badgeLabels[verificationStatus]}</span>
        </aside>
      )}

      <section>{children}</section>
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        <button type="button" onClick={onBack} disabled={!onBack || !canGoBack} className="rounded-md border px-4 py-2 text-sm disabled:opacity-40">Back</button>
        <div className="flex flex-wrap gap-2">
          {onSkip && <button type="button" onClick={onSkip} className="rounded-md px-4 py-2 text-sm text-muted-foreground hover:bg-muted">Skip for now</button>}
          <button type="button" onClick={onContinue} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">{continueLabel}</button>
        </div>
      </footer>
    </main>
  );
}

export default OnboardingStepShell;
