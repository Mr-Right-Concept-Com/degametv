import type { ReactNode } from "react";
import { lazy } from "react";
import { Navigate } from "@/lib/routing/router-compat";
import { FeatureGate } from "@/components/auth/FeatureGate";
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ProtectedCreatorRoute } from "@/components/auth/ProtectedCreatorRoute";

const Index = lazy(() => import("@/pages/Index"));
const Cinema = lazy(() => import("@/pages/Cinema"));
const Auth = lazy(() => import("@/pages/Auth"));
const Start = lazy(() => import("@/pages/Start"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const MovieLanding = lazy(() => import("@/pages/MovieLanding"));
const ContentLanding = lazy(() => import("@/pages/ContentLanding"));
const RefundPolicy = lazy(() => import("@/pages/RefundPolicy"));
const Terms = lazy(() => import("@/pages/Terms"));
const Privacy = lazy(() => import("@/pages/Privacy"));
const FAQ = lazy(() => import("@/pages/FAQ"));
const Contact = lazy(() => import("@/pages/Contact"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const Producers = lazy(() => import("@/pages/Producers"));
const CreatorOnboarding = lazy(() => import("@/pages/studio/CreatorOnboarding"));
const ProductionStorefront = lazy(() => import("@/pages/storefront/ProductionStorefront"));
const Dashboard = lazy(() => import("@/pages/admin/Dashboard"));
const Users = lazy(() => import("@/pages/admin/Users"));
const Screenings = lazy(() => import("@/pages/admin/Screenings"));
const PromoCodes = lazy(() => import("@/pages/admin/PromoCodes"));
const PaymentGatewaySettings = lazy(() => import("@/pages/admin/PaymentGatewaySettings"));
const ProducerDashboard = lazy(() => import("@/pages/admin/ProducerDashboard"));
const FilmmakerPortal = lazy(() => import("@/pages/admin/filmmaker/FilmmakerPortal"));
const FilmmakerApplications = lazy(() => import("@/pages/admin/FilmmakerApplications"));
const StudioApplications = lazy(() => import("@/pages/admin/StudioApplications"));
const EmailSettings = lazy(() => import("@/pages/admin/settings/EmailSettings"));
const WhiteLabel = lazy(() => import("@/pages/admin/settings/WhiteLabel"));
const BrandProfiles = lazy(() => import("@/pages/admin/settings/BrandProfiles"));
const PlatformTestEnvironment = lazy(() => import("@/pages/admin/settings/PlatformTestEnvironment"));
const TicketManagement = lazy(() => import("@/pages/admin/ticketing/TicketManagement"));
const Payouts = lazy(() => import("@/pages/admin/Payouts"));
const Godmode = lazy(() => import("@/pages/admin/Godmode"));
const GiftCatalog = lazy(() => import("@/pages/admin/GiftCatalog"));
const SupportAdmin = lazy(() => import("@/pages/admin/SupportAdmin"));
const BuyTicket = lazy(() => import("@/pages/BuyTicket"));
const WatchMovie = lazy(() => import("@/pages/WatchMovie"));
const LiveWatch = lazy(() => import("@/pages/LiveWatch"));
const LiveGuestClaim = lazy(() => import("@/pages/LiveGuestClaim"));
const PaymentReturn = lazy(() => import("@/pages/PaymentReturn"));
const EventInviteAccept = lazy(() => import("@/pages/EventInviteAccept"));
const InvitedEvent = lazy(() => import("@/pages/InvitedEvent"));
const UserDashboard = lazy(() => import("@/pages/UserDashboard"));
const SupportCenter = lazy(() => import("@/pages/SupportCenter"));
const SupportAgentInbox = lazy(() => import("@/pages/SupportAgentInbox"));
const SupportKnowledgebase = lazy(() => import("@/pages/admin/SupportKnowledgebase"));
const StudioDashboard = lazy(() => import("@/pages/studio/StudioDashboard"));
const StudioOrganizationPage = lazy(() => import("@/pages/studio/StudioOrganizationPage"));
const StudioCreate = lazy(() => import("@/pages/studio/StudioCreate"));
const StudioMovies = lazy(() => import("@/pages/studio/StudioMovies"));
const StudioScreenings = lazy(() => import("@/pages/studio/StudioScreenings"));
const StudioEarnings = lazy(() => import("@/pages/studio/StudioEarnings"));
const StudioAnalytics = lazy(() => import("@/pages/studio/StudioAnalytics"));
const StudioLive = lazy(() => import("@/pages/studio/StudioLive"));
const StudioFanBlast = lazy(() => import("@/pages/studio/StudioFanBlast"));
const StudioTeam = lazy(() => import("@/pages/studio/StudioTeam"));
const StudioProfile = lazy(() => import("@/pages/studio/StudioProfile"));

export const legacyRouteDefinitions = {
  home: { path: "/", element: <Index /> },
  cinema: { path: "/cinema", element: <Cinema /> },
  cinemaDetail: { path: "/cinema/:id", element: <Navigate to="/cinema" replace /> },
  movie: { path: "/movie/:slug", element: <FeatureGate featureKey="cinema.catalogue"><MovieLanding /></FeatureGate> },
  content: { path: "/content/:id", element: <FeatureGate featureKey="cinema.catalogue"><ContentLanding /></FeatureGate> },
  auth: { path: "/auth", element: <Auth /> },
  start: { path: "/start", element: <ProtectedRoute><Start /></ProtectedRoute> },
  creatorOnboarding: { path: "/creator/onboarding", element: <ProtectedRoute><CreatorOnboarding /></ProtectedRoute> },
  production: { path: "/production", element: <ProductionStorefront /> },
  resetPassword: { path: "/reset-password", element: <ResetPassword /> },
  refundPolicy: { path: "/refund-policy", element: <RefundPolicy /> },
  terms: { path: "/terms", element: <Terms /> },
  privacy: { path: "/privacy", element: <Privacy /> },
  faq: { path: "/faq", element: <FAQ /> },
  contact: { path: "/contact", element: <Contact /> },
  producers: { path: "/producers", element: <Producers /> },
  applyFilmmaker: { path: "/apply-filmmaker", element: <Navigate to="/creator/onboarding" replace /> },
  buy: { path: "/buy/:slug", element: <FeatureGate featureKey="cinema.ticketing"><BuyTicket /></FeatureGate> },
  watch: { path: "/watch/:watchCode", element: <FeatureGate featureKey="cinema.replay"><WatchMovie /></FeatureGate> },
  liveWatch: { path: "/live/watch/:streamId", element: <FeatureGate featureKey="cinema.live_playback"><LiveWatch /></FeatureGate> },
  liveClaim: { path: "/live/claim", element: <FeatureGate featureKey="cinema.guest_claim"><LiveGuestClaim /></FeatureGate> },
  paymentReturn: { path: "/payment/return", element: <PaymentReturn /> },
  eventInviteAccept: { path: "/event-invite/accept", element: <EventInviteAccept /> },
  invited: { path: "/invited/:screeningId", element: <ProtectedRoute><InvitedEvent /></ProtectedRoute> },
  tickets: { path: "/tickets", element: <FeatureGate featureKey="cinema.ticketing"><ProtectedRoute><Navigate to="/dashboard?tab=tickets" replace /></ProtectedRoute></FeatureGate> },
  dashboard: { path: "/dashboard", element: <ProtectedRoute><UserDashboard /></ProtectedRoute> },
  support: { path: "/support", element: <ProtectedRoute><SupportCenter /></ProtectedRoute> },
  supportAgent: { path: "/support/agent", element: <ProtectedRoute><SupportAgentInbox /></ProtectedRoute> },
  filmmaker: { path: "/filmmaker", element: <Navigate to="/creator/onboarding" replace /> },
  studio: { path: "/studio", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.dashboard"><StudioDashboard /></FeatureGate></ProtectedCreatorRoute> },
  studioPage: { path: "/studio/page", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.dashboard"><StudioOrganizationPage /></FeatureGate></ProtectedCreatorRoute> },
  studioCreate: { path: "/studio/create", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.submissions"><StudioCreate /></FeatureGate></ProtectedCreatorRoute> },
  studioMovies: { path: "/studio/movies", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.catalogue"><StudioMovies /></FeatureGate></ProtectedCreatorRoute> },
  studioSubmit: { path: "/studio/submit", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.submissions"><Navigate to="/studio/create" replace /></FeatureGate></ProtectedCreatorRoute> },
  studioScreenings: { path: "/studio/screenings", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.screenings"><StudioScreenings /></FeatureGate></ProtectedCreatorRoute> },
  studioEarnings: { path: "/studio/earnings", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.earnings"><StudioEarnings /></FeatureGate></ProtectedCreatorRoute> },
  studioAnalytics: { path: "/studio/analytics", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.analytics"><StudioAnalytics /></FeatureGate></ProtectedCreatorRoute> },
  studioAnalyticsScreening: { path: "/studio/analytics/:screeningId", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.analytics"><StudioAnalytics /></FeatureGate></ProtectedCreatorRoute> },
  studioLive: { path: "/studio/live", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.live"><Navigate to="/studio/create?flow=live&type=live" replace /></FeatureGate></ProtectedCreatorRoute> },
  studioLiveManage: { path: "/studio/live/manage", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.live"><StudioLive /></FeatureGate></ProtectedCreatorRoute> },
  studioTeam: { path: "/studio/team", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.team"><StudioTeam /></FeatureGate></ProtectedCreatorRoute> },
  studioProfile: { path: "/studio/profile", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.profile"><StudioProfile /></FeatureGate></ProtectedCreatorRoute> },
  studioFanBlast: { path: "/studio/fan-blast", element: <ProtectedCreatorRoute><FeatureGate featureKey="creator.fan_blast"><StudioFanBlast /></FeatureGate></ProtectedCreatorRoute> },
  admin: { path: "/admin", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.dashboard"><Dashboard /></FeatureGate></ProtectedAdminRoute> },
  adminUsers: { path: "/admin/users", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.user_management"><Users /></FeatureGate></ProtectedAdminRoute> },
  adminScreenings: { path: "/admin/screenings", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.content_management"><Screenings /></FeatureGate></ProtectedAdminRoute> },
  adminTickets: { path: "/admin/tickets", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.content_management"><TicketManagement /></FeatureGate></ProtectedAdminRoute> },
  adminPromoCodes: { path: "/admin/promo-codes", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.marketing"><PromoCodes /></FeatureGate></ProtectedAdminRoute> },
  adminSales: { path: "/admin/sales", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.finance"><ProducerDashboard /></FeatureGate></ProtectedAdminRoute> },
  adminPayouts: { path: "/admin/payouts", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.finance"><Payouts /></FeatureGate></ProtectedAdminRoute> },
  adminGifts: { path: "/admin/gifts", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.finance"><GiftCatalog /></FeatureGate></ProtectedAdminRoute> },
  adminSupport: { path: "/admin/support", element: <ProtectedAdminRoute><SupportAdmin /></ProtectedAdminRoute> },
  adminSupportKnowledgebase: { path: "/admin/support/knowledgebase", element: <ProtectedAdminRoute><SupportKnowledgebase /></ProtectedAdminRoute> },
  adminGodmode: { path: "/admin/godmode", element: <ProtectedAdminRoute><Godmode /></ProtectedAdminRoute> },
  adminFilmmaker: { path: "/admin/filmmaker", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.verification"><FilmmakerPortal /></FeatureGate></ProtectedAdminRoute> },
  adminFilmmakerApplications: { path: "/admin/filmmaker-applications", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.verification"><FilmmakerApplications /></FeatureGate></ProtectedAdminRoute> },
  adminStudioApplications: { path: "/admin/studio-applications", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.verification"><StudioApplications /></FeatureGate></ProtectedAdminRoute> },
  adminPaymentGateways: { path: "/admin/settings/payment-gateways", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.providers"><PaymentGatewaySettings /></FeatureGate></ProtectedAdminRoute> },
  adminEmail: { path: "/admin/settings/email", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.providers"><EmailSettings /></FeatureGate></ProtectedAdminRoute> },
  adminBranding: { path: "/admin/settings/branding", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.branding"><WhiteLabel /></FeatureGate></ProtectedAdminRoute> },
  adminBrandProfiles: { path: "/admin/settings/brand-profiles", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.branding"><BrandProfiles /></FeatureGate></ProtectedAdminRoute> },
  adminVerification: { path: "/admin/settings/verification", element: <ProtectedAdminRoute><FeatureGate featureKey="admin.branding"><PlatformTestEnvironment /></FeatureGate></ProtectedAdminRoute> },
  notFound: { path: "*", element: <NotFound /> },
} satisfies Record<string, { path: string; element: ReactNode }>;

export type LegacyRouteKey = keyof typeof legacyRouteDefinitions;

export function getLegacyRouteDefinition(key: LegacyRouteKey) {
  return legacyRouteDefinitions[key];
}
