import { useCallback, useEffect, useState } from "react";
import { clearUpdateReload, hasActiveUpdateGuard, hasRecentUpdateReload, markUpdateReload } from "@/services/pwaUpdateGuards";

type VersionResponse = { allowed?: boolean; updateAvailable?: boolean; minimumAppVersion?: string; apiVersion?: string };

export function PwaUpdateManager() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [deferred, setDeferred] = useState(false);
  const [version, setVersion] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    clearUpdateReload();
    let disposed = false;
    const pollVersion = async () => {
      try {
        const response = await fetch("/api/public/version", { cache: "no-store", credentials: "same-origin", headers: { "App-Version": "0.0.0", "App-Platform": "web" } });
        if (!response.ok) return;
        const payload = await response.json() as VersionResponse;
        if (payload.updateAvailable || payload.allowed === false) setVersion(payload.minimumAppVersion ?? "latest");
      } catch { /* Offline clients keep using the current shell. */ }
    };
    void pollVersion();
    const poll = window.setInterval(() => { void pollVersion(); }, 5 * 60_000);
    if (!("serviceWorker" in navigator)) return () => window.clearInterval(poll);

    void navigator.serviceWorker.register("/sw.js").then((reg) => {
      if (disposed) return;
      setRegistration(reg);
      setWaiting(Boolean(reg.waiting));
      const onUpdate = () => setWaiting(Boolean(reg.waiting));
      reg.addEventListener("updatefound", onUpdate);
      reg.installing?.addEventListener("statechange", onUpdate);
      void reg.update().catch(() => setError(true));
      return () => reg.removeEventListener("updatefound", onUpdate);
    }).catch(() => setError(true));

    const onController = () => {
      if (hasRecentUpdateReload()) { setError(true); return; }
      markUpdateReload();
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onController);
    const onGuardChange = () => setDeferred(hasActiveUpdateGuard());
    const markDirty = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLElement) target.closest("form")?.setAttribute("data-dirty", "true");
      onGuardChange();
    };
    const clearDirty = (event: Event) => {
      if (event.target instanceof HTMLFormElement) event.target.removeAttribute("data-dirty");
      onGuardChange();
    };
    document.addEventListener("input", markDirty, true);
    document.addEventListener("change", markDirty, true);
    document.addEventListener("submit", clearDirty, true);
    window.addEventListener("degame:update-guard-change", onGuardChange);
    const guardPoll = window.setInterval(onGuardChange, 2_000);
    return () => {
      disposed = true;
      window.clearInterval(poll);
      window.clearInterval(guardPoll);
      navigator.serviceWorker.removeEventListener("controllerchange", onController);
      window.removeEventListener("degame:update-guard-change", onGuardChange);
      document.removeEventListener("input", markDirty, true);
      document.removeEventListener("change", markDirty, true);
      document.removeEventListener("submit", clearDirty, true);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    if (!registration?.waiting || hasActiveUpdateGuard()) { setDeferred(true); return; }
    markUpdateReload();
    registration.waiting.postMessage({ type: "SKIP_WAITING" });
  }, [registration]);

  if (!waiting && !version && !error) return null;
  return <aside role="status" aria-live="polite" className="fixed bottom-4 right-4 z-[100] max-w-sm rounded-xl border bg-background p-4 shadow-xl">
    <p className="text-sm font-medium">{error ? "Update could not be verified" : waiting ? "A DeGame update is ready" : "A newer DeGame version is available"}</p>
    {version && <p className="mt-1 text-xs text-muted-foreground">The server reports an update is available{version !== "latest" ? ` (minimum ${version})` : ""}.</p>}
    {deferred && <p className="mt-1 text-xs text-muted-foreground">Update paused while a payment, broadcast, playback, or unsaved form is active.</p>}
    {error ? <button className="mt-3 text-sm underline" onClick={() => window.location.reload()}>Retry after saving your work</button> : <button className="mt-3 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={applyUpdate} disabled={!waiting || deferred}>Update when safe</button>}
  </aside>;
}
