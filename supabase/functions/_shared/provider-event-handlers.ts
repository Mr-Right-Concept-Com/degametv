export type EmailEventStatus =
  | "accepted" | "delivered" | "delivery_delayed" | "bounced"
  | "complained" | "failed" | "suppressed" | "opened" | "clicked";

export function emailEventStatus(eventType: string): EmailEventStatus | null {
  const statuses: Record<string, EmailEventStatus> = {
    "email.sent": "accepted",
    "email.delivered": "delivered",
    "email.delivery_delayed": "delivery_delayed",
    "email.bounced": "bounced",
    "email.complained": "complained",
    "email.failed": "failed",
    "email.suppressed": "suppressed",
    "email.opened": "opened",
    "email.clicked": "clicked",
  };
  return statuses[eventType] ?? null;
}

export function emailSuppressionReason(
  eventType: string,
  bounceType: string | null,
): "hard_bounce" | "spam_complaint" | null {
  if (eventType === "email.complained") return "spam_complaint";
  if (eventType === "email.bounced" && ["hard", "permanent"].includes((bounceType ?? "").toLowerCase())) return "hard_bounce";
  return null;
}

export function pushEventStatus(eventType: string): "delivered" | "failed" | "sent" | null {
  const normalized = eventType.toLowerCase();
  if (normalized.includes("delivered")) return "delivered";
  if (normalized.includes("failed") || normalized.includes("bounce")) return "failed";
  if (normalized.includes("sent") || normalized.includes("accepted")) return "sent";
  return null;
}

export function safeProviderEventMetadata(data: Record<string, unknown>): Record<string, string | number | boolean> {
  const result: Record<string, string | number | boolean> = {};
  for (const key of ["status", "type", "bounce_type", "reason_code", "resource_type", "country", "currency", "duration_ms"]) {
    const value = data[key];
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") result[key] = value;
  }
  return result;
}
