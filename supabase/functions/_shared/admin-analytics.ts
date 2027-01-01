export interface AnalyticsRoleAssignment {
  role: string;
  tenant_id: string | null;
}

export type AnalyticsAccessScope =
  | { kind: "platform"; tenantIds: string[] }
  | { kind: "tenant"; tenantIds: string[] }
  | { kind: "denied"; tenantIds: [] };

/** Resolve analytics visibility only from persisted role assignments and tenant scope. */
export function resolveAnalyticsAccessScope(roles: readonly AnalyticsRoleAssignment[]): AnalyticsAccessScope {
  if (roles.some((row) => row.role === "super_admin" && row.tenant_id === null)) {
    return { kind: "platform", tenantIds: [] };
  }

  const tenantIds = [...new Set(roles
    .filter((row) => (row.role === "super_admin" || row.role === "platform_admin") && row.tenant_id !== null)
    .map((row) => row.tenant_id as string))];

  return tenantIds.length > 0
    ? { kind: "tenant", tenantIds }
    : { kind: "denied", tenantIds: [] };
}

export interface PlaybackSessionRow {
  screening_id: string;
  ticket_id: string | null;
  user_id: string | null;
  country_code: string | null;
  started_at: string;
  last_seen_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
}
export interface ScreeningAnalyticsRow {
  id: string;
  title: string | null;
  event_type: string | null;
  max_streams_per_ticket: number | null;
  max_concurrent_streams: number | null;
}
export interface ContentPerformanceRow {
  screeningId: string; title: string | null; eventType: string | null;
  plays: number; uniqueViewers: number; activeSessions: number;
}
export interface TicketConcurrencySignal {
  ticketId: string; screeningId: string; screeningTitle: string | null;
  activeSessions: number; allowedSessions: number;
}
export interface ScreeningConcurrencySignal {
  screeningId: string; screeningTitle: string | null;
  activeSessions: number; allowedSessions: number;
}
export interface MultiCountrySignal {
  ticketId: string; screeningId: string; screeningTitle: string | null;
  activeSessions: number; countries: string[];
}
export interface PlaybackAnalytics {
  playbackStarts: number; uniqueViewers: number; activeSessions: number; meanSessionMinutes: number | null;
  contentPerformance: ContentPerformanceRow[];
  playbackIntegrity: {
    activeSessions: number; flaggedTickets: number; flaggedScreenings: number;
    overTicketConcurrency: TicketConcurrencySignal[];
    overScreeningConcurrency: ScreeningConcurrencySignal[];
    multiCountry: MultiCountrySignal[];
  };
}
/** Aggregate observable playback facts; signals are not an automated fraud verdict. */
export function aggregatePlaybackAnalytics(
  playbackRows: PlaybackSessionRow[], activeRows: PlaybackSessionRow[],
  screeningRows: ScreeningAnalyticsRow[], now: number,
): PlaybackAnalytics {
  const screeningById = new Map(screeningRows.map((screening) => [screening.id, screening]));
  const viewers = new Set<string>();
  const durations: number[] = [];
  const byScreening = new Map<string, {
    screeningId: string; title: string | null; eventType: string | null;
    plays: number; viewers: Set<string>; activeSessions: number;
  }>();
  for (const session of playbackRows) {
    if (session.user_id) viewers.add(session.user_id);
    const screening = screeningById.get(session.screening_id);
    const aggregate = byScreening.get(session.screening_id) ?? {
      screeningId: session.screening_id, title: screening?.title ?? null,
      eventType: screening?.event_type ?? null, plays: 0, viewers: new Set<string>(), activeSessions: 0,
    };
    aggregate.plays += 1;
    if (session.user_id) aggregate.viewers.add(session.user_id);
    byScreening.set(session.screening_id, aggregate);
    const startedAt = Date.parse(session.started_at);
    const lastSeenAt = session.last_seen_at ? Date.parse(session.last_seen_at) : startedAt;
    const expiresAt = session.expires_at ? Date.parse(session.expires_at) : now;
    const observedEnd = Math.min(
      Number.isFinite(lastSeenAt) ? lastSeenAt : startedAt,
      Number.isFinite(expiresAt) ? expiresAt : now, now,
    );
    if (Number.isFinite(startedAt) && Number.isFinite(observedEnd) && observedEnd >= startedAt) {
      durations.push((observedEnd - startedAt) / 60_000);
    }
  }
  const activeByScreening = new Map<string, PlaybackSessionRow[]>();
  const activeByTicket = new Map<string, PlaybackSessionRow[]>();
  for (const session of activeRows) {
    const screeningSessions = activeByScreening.get(session.screening_id) ?? [];
    screeningSessions.push(session);
    activeByScreening.set(session.screening_id, screeningSessions);
    if (session.ticket_id) {
      const key = `${session.screening_id}:${session.ticket_id}`;
      const ticketSessions = activeByTicket.get(key) ?? [];
      ticketSessions.push(session);
      activeByTicket.set(key, ticketSessions);
    }
  }
  for (const [screeningId, aggregate] of byScreening) {
    aggregate.activeSessions = activeByScreening.get(screeningId)?.length ?? 0;
  }
  const overTicketConcurrency: TicketConcurrencySignal[] = [];
  const multiCountry: MultiCountrySignal[] = [];
  const flaggedTickets = new Set<string>();
  const flaggedScreenings = new Set<string>();
  for (const sessions of activeByTicket.values()) {
    const first = sessions[0];
    const screening = screeningById.get(first.screening_id);
    const ticketId = first.ticket_id;
    if (!ticketId) continue;
    const title = screening?.title ?? null;
    const allowed = screening?.max_streams_per_ticket;
    if (typeof allowed === "number" && Number.isFinite(allowed) && allowed > 0 && sessions.length > allowed) {
      overTicketConcurrency.push({
        ticketId, screeningId: first.screening_id, screeningTitle: title,
        activeSessions: sessions.length, allowedSessions: allowed,
      });
      flaggedTickets.add(ticketId);
      flaggedScreenings.add(first.screening_id);
    }
    const countries = [...new Set(
      sessions.map((session) => session.country_code?.trim().toUpperCase())
        .filter((country): country is string => Boolean(country)),
    )].sort();
    if (countries.length > 1) {
      multiCountry.push({
        ticketId, screeningId: first.screening_id, screeningTitle: title,
        activeSessions: sessions.length, countries,
      });
      flaggedTickets.add(ticketId);
      flaggedScreenings.add(first.screening_id);
    }
  }
  const overScreeningConcurrency: ScreeningConcurrencySignal[] = [];
  for (const [screeningId, sessions] of activeByScreening) {
    const screening = screeningById.get(screeningId);
    const allowed = screening?.max_concurrent_streams;
    if (typeof allowed === "number" && Number.isFinite(allowed) && allowed > 0 && sessions.length > allowed) {
      overScreeningConcurrency.push({
        screeningId, screeningTitle: screening?.title ?? null,
        activeSessions: sessions.length, allowedSessions: allowed,
      });
      flaggedScreenings.add(screeningId);
    }
  }
  const contentPerformance = [...byScreening.values()].map((row) => ({
    screeningId: row.screeningId, title: row.title, eventType: row.eventType,
    plays: row.plays, uniqueViewers: row.viewers.size, activeSessions: row.activeSessions,
  })).sort((a, b) => b.plays - a.plays || b.uniqueViewers - a.uniqueViewers);
  const meanSessionMinutes = durations.length
    ? Math.round((durations.reduce((sum, duration) => sum + duration, 0) / durations.length) * 10) / 10
    : null;
  return {
    playbackStarts: playbackRows.length, uniqueViewers: viewers.size,
    activeSessions: activeRows.length, meanSessionMinutes, contentPerformance,
    playbackIntegrity: {
      activeSessions: activeRows.length, flaggedTickets: flaggedTickets.size, flaggedScreenings: flaggedScreenings.size,
      overTicketConcurrency: overTicketConcurrency.sort((a, b) => b.activeSessions - a.activeSessions),
      overScreeningConcurrency: overScreeningConcurrency.sort((a, b) => b.activeSessions - a.activeSessions),
      multiCountry: multiCountry.sort((a, b) => b.countries.length - a.countries.length),
    },
  };
}
