export type AnalyticsRange = "24h" | "7d" | "30d" | "90d";

export interface PlaybackSessionRow {
  screening_id: string;
  ticket_id: string;
  user_id: string;
  country_code: string | null;
  started_at: string;
  last_seen_at: string;
}

export interface ScreeningAnalyticsRow {
  id: string;
  title: string | null;
  event_type: string | null;
  max_streams_per_ticket: number;
  max_concurrent_streams: number;
}

const RANGE_MS: Record<AnalyticsRange, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
  "90d": 90 * 24 * 60 * 60 * 1000,
};

export function getAnalyticsWindowStart(range: AnalyticsRange, now = new Date()): string {
  return new Date(now.getTime() - RANGE_MS[range]).toISOString();
}

export function aggregatePlaybackAnalytics(
  windowSessions: PlaybackSessionRow[],
  activeSessions: PlaybackSessionRow[],
  screenings: ScreeningAnalyticsRow[],
  activeSessionTotal = activeSessions.length,
) {
  const screeningById = new Map(screenings.map((screening) => [screening.id, screening]));
  const performance = new Map<string, { plays: number; viewers: Set<string> }>();
  for (const session of windowSessions) {
    const item = performance.get(session.screening_id) ?? { plays: 0, viewers: new Set<string>() };
    item.plays += 1;
    item.viewers.add(session.user_id);
    performance.set(session.screening_id, item);
  }

  const activeByScreening = new Map<string, number>();
  const activeByTicket = new Map<string, { screeningId: string; count: number; countries: Set<string> }>();
  for (const session of activeSessions) {
    activeByScreening.set(session.screening_id, (activeByScreening.get(session.screening_id) ?? 0) + 1);
    const ticket = activeByTicket.get(session.ticket_id) ?? {
      screeningId: session.screening_id,
      count: 0,
      countries: new Set<string>(),
    };
    ticket.count += 1;
    if (session.country_code && session.country_code.trim().length >= 2) ticket.countries.add(session.country_code.trim().toUpperCase());
    activeByTicket.set(session.ticket_id, ticket);
  }

  const performanceRows = [...performance.entries()].map(([screeningId, item]) => {
    const screening = screeningById.get(screeningId);
    return {
      screeningId,
      title: screening?.title ?? null,
      eventType: screening?.event_type ?? null,
      plays: item.plays,
      uniqueViewers: item.viewers.size,
      activeSessions: activeByScreening.get(screeningId) ?? 0,
    };
  }).sort((a, b) => b.plays - a.plays);
  const contentPerformance = performanceRows.slice(0, 100);

  const overTicketConcurrency = [...activeByTicket.entries()].flatMap(([ticketId, item]) => {
    const screening = screeningById.get(item.screeningId);
    if (!screening) return [];
    const allowedSessions = screening.max_streams_per_ticket;
    return item.count > allowedSessions ? [{
      ticketId,
      screeningId: item.screeningId,
      screeningTitle: screening?.title ?? null,
      activeSessions: item.count,
      allowedSessions,
    }] : [];
  });

  const overScreeningConcurrency = [...activeByScreening.entries()].flatMap(([screeningId, count]) => {
    const screening = screeningById.get(screeningId);
    if (!screening) return [];
    const allowedSessions = screening.max_concurrent_streams;
    return count > allowedSessions ? [{
      screeningId,
      screeningTitle: screening?.title ?? null,
      activeSessions: count,
      allowedSessions,
    }] : [];
  });

  const multiCountry = [...activeByTicket.entries()].flatMap(([ticketId, item]) => {
    if (item.countries.size <= 1) return [];
    const screening = screeningById.get(item.screeningId);
    return [{
      ticketId,
      screeningId: item.screeningId,
      screeningTitle: screening?.title ?? null,
      activeSessions: item.count,
      countries: [...item.countries].sort(),
    }];
  });

  const flaggedTicketIds = new Set([
    ...overTicketConcurrency.map((item) => item.ticketId),
    ...multiCountry.map((item) => item.ticketId),
  ]);
  const truncated = performanceRows.length > 100
    || overTicketConcurrency.length > 100
    || overScreeningConcurrency.length > 100
    || multiCountry.length > 100;

  return {
    contentPerformance,
    playbackIntegrity: {
      activeSessions: activeSessionTotal,
      flaggedTickets: flaggedTicketIds.size,
      flaggedScreenings: overScreeningConcurrency.length,
      overTicketConcurrency: overTicketConcurrency.slice(0, 100),
      overScreeningConcurrency: overScreeningConcurrency.slice(0, 100),
      multiCountry: multiCountry.slice(0, 100),
    },
    truncated,
  };
}
