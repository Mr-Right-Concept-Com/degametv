import { BackendUnavailableError } from "./lovable-api";

/** "Sat 2 Jan, 19:00" in the phone's own locale and time zone; an unscheduled listing says so. */
export function whenLabel(startsAt: string | null): string {
  if (!startsAt) return "Date to be announced";
  const date = new Date(startsAt);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  const day = date.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  const time = date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return `${day}, ${time}`;
}

/** A wallet amount in its own currency; a code the phone does not know is shown as plain text. */
export function moneyLabel(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** A short plain-language reason for a failed request; never the raw error. */
export function loadFailure(error: unknown, what: string): string {
  if (error instanceof BackendUnavailableError) {
    return "DeGame can't be reached from this preview.";
  }
  return `We couldn't load ${what}. Check your connection and try again.`;
}
