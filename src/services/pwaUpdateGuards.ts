const FLOW_KEY = "degame:update-flow";
const RELOAD_KEY = "degame:update-reload";
export type UpdateFlow = "payment" | "broadcast" | "playback" | "unsaved-form";

export function setUpdateFlow(flow: UpdateFlow, active: boolean) {
  const current = new Set<string>(JSON.parse(sessionStorage.getItem(FLOW_KEY) ?? "[]"));
  if (active) current.add(flow);
  else current.delete(flow);
  sessionStorage.setItem(FLOW_KEY, JSON.stringify([...current]));
  window.dispatchEvent(new Event("degame:update-guard-change"));
}

export function hasActiveUpdateGuard() {
  const stored = new Set<string>(JSON.parse(sessionStorage.getItem(FLOW_KEY) ?? "[]"));
  const dirtyForm = document.querySelector("form[data-dirty='true'], form[data-unsaved='true']") !== null;
  const activeMedia = [...document.querySelectorAll<HTMLMediaElement>("video, audio")].some((media) => !media.paused && !media.ended);
  const explicitFlow = document.querySelector("[data-payment-active='true'], [data-broadcast-active='true'], [data-live-broadcast='active']") !== null;
  return stored.size > 0 || dirtyForm || activeMedia || explicitFlow;
}

export function markUpdateReload() { sessionStorage.setItem(RELOAD_KEY, String(Date.now())); }
export function clearUpdateReload() { sessionStorage.removeItem(RELOAD_KEY); }
export function hasRecentUpdateReload() {
  const value = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
  return value > 0 && Date.now() - value < 60_000;
}
