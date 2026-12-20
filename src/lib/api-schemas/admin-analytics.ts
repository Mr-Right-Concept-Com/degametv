import { z } from "zod/v4";
export const AnalyticsRange = z.enum(["24h", "7d", "30d", "90d"]);
const NonNegativeCount = z.number().int().nonnegative();
export const AdminAnalyticsOverviewSchema = z.object({
  range: AnalyticsRange, generatedAt: z.iso.datetime({ offset: true }), windowStart: z.iso.datetime({ offset: true }), truncated: z.boolean(),
  summary: z.object({
    newAccounts: NonNegativeCount, paidScreeningTickets: NonNegativeCount, livePassesIssued: NonNegativeCount,
    playbackStarts: NonNegativeCount, uniqueViewers: NonNegativeCount, activeSessions: NonNegativeCount,
    meanSessionMinutes: z.number().nonnegative().nullable(),
  }),
  contentPerformance: z.array(z.object({
    screeningId: z.uuid(), title: z.string().nullable(), eventType: z.string().nullable(),
    plays: NonNegativeCount, uniqueViewers: NonNegativeCount, activeSessions: NonNegativeCount,
  })),
  playbackIntegrity: z.object({
    activeSessions: NonNegativeCount, flaggedTickets: NonNegativeCount, flaggedScreenings: NonNegativeCount,
    overTicketConcurrency: z.array(z.object({
      ticketId: z.uuid(), screeningId: z.uuid(), screeningTitle: z.string().nullable(),
      activeSessions: NonNegativeCount, allowedSessions: z.number().int().positive(),
    })),
    overScreeningConcurrency: z.array(z.object({
      screeningId: z.uuid(), screeningTitle: z.string().nullable(),
      activeSessions: NonNegativeCount, allowedSessions: z.number().int().positive(),
    })),
    multiCountry: z.array(z.object({
      ticketId: z.uuid(), screeningId: z.uuid(), screeningTitle: z.string().nullable(),
      activeSessions: NonNegativeCount, countries: z.array(z.string().min(2)),
    })),
  }),
});
export type AnalyticsRange = z.infer<typeof AnalyticsRange>;
export type AdminAnalyticsOverview = z.infer<typeof AdminAnalyticsOverviewSchema>;
