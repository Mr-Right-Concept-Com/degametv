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

export const routePageElements = {
  home: <Index />,
  cinema: <Cinema />,
  cinemaDetail: <Navigate to="/cinema" replace />,
  movie: <FeatureGate featureKey="cinema.catalogue"><MovieLanding /></FeatureGate>,
  content: <FeatureGate featureKey="cinema.catalogue"><ContentLanding /></FeatureGate>,
  auth: <Auth />,
  start: <ProtectedRoute><Start /></ProtectedRoute>,
  creatorOnboarding: <ProtectedRoute><CreatorOnboarding /></ProtectedRoute>,
  production: <ProductionStorefront />,
  resetPassword: <ResetPassword />,
  refundPolicy: <RefundPolicy />,
  terms: <Terms />,
  privacy: <Privacy />,
  faq: <FAQ />,
  contact: <Contact />,
  producers: <Producers />,
  applyFilmmaker: <Navigate to="/creator/onboarding" replace />,
  buy: <FeatureGate featureKey="cinema.ticketing"><BuyTicket /></FeatureGate>,
  watch: <FeatureGate featureKey="cinema.replay"><WatchMovie /></FeatureGate>,
  liveWatch: <FeatureGate featureKey="cinema.live_playback"><LiveWatch /></FeatureGate>,
  liveClaim: <FeatureGate featureKey="cinema.guest_claim"><LiveGuestClaim /></FeatureGate>,
  paymentReturn: <PaymentReturn />,
  eventInviteAccept: <EventInviteAccept />,
  invited: <ProtectedRoute><InvitedEvent /></ProtectedRoute>,
  tickets: <FeatureGate featureKey="cinema.ticketing"><ProtectedRoute><Navigate to="/dashboard?tab=tickets" replace /></ProtectedRoute></FeatureGate>,
  dashboard: <ProtectedRoute><UserDashboard /></ProtectedRoute>,
  support: <ProtectedRoute><SupportCenter /></ProtectedRoute>,
  supportAgent: <ProtectedRoute><SupportAgentInbox /></ProtectedRoute>,
  filmmaker: <Navigate to="/creator/onboarding" replace />,
  studio: <ProtectedCreatorRoute><FeatureGate featureKey="creator.dashboard"><StudioDashboard /></FeatureGate></ProtectedCreatorRoute>,
  studioPage: <ProtectedCreatorRoute><FeatureGate featureKey="creator.dashboard"><StudioOrganizationPage /></FeatureGate></ProtectedCreatorRoute>,
  studioCreate: <ProtectedCreatorRoute><FeatureGate featureKey="creator.submissions"><StudioCreate /></FeatureGate></ProtectedCreatorRoute>,
  studioMovies: <ProtectedCreatorRoute><FeatureGate featureKey="creator.catalogue"><StudioMovies /></FeatureGate></ProtectedCreatorRoute>,
  studioSubmit: <ProtectedCreatorRoute><FeatureGate featureKey="creator.submissions"><Navigate to="/studio/create" replace /></FeatureGate></ProtectedCreatorRoute>,
  studioScreenings: <ProtectedCreatorRoute><FeatureGate featureKey="creator.screenings"><StudioScreenings /></FeatureGate></ProtectedCreatorRoute>,
  studioEarnings: <ProtectedCreatorRoute><FeatureGate featureKey="creator.earnings"><StudioEarnings /></FeatureGate></ProtectedCreatorRoute>,
  studioAnalytics: <ProtectedCreatorRoute><FeatureGate featureKey="creator.analytics"><StudioAnalytics /></FeatureGate></ProtectedCreatorRoute>,
  studioAnalyticsScreening: <ProtectedCreatorRoute><FeatureGate featureKey="creator.analytics"><StudioAnalytics /></FeatureGate></ProtectedCreatorRoute>,
  studioLive: <ProtectedCreatorRoute><FeatureGate featureKey="creator.live"><Navigate to="/studio/create?flow=live&type=live" replace /></FeatureGate></ProtectedCreatorRoute>,
  studioLiveManage: <ProtectedCreatorRoute><FeatureGate featureKey="creator.live"><StudioLive /></FeatureGate></ProtectedCreatorRoute>,
  studioTeam: <ProtectedCreatorRoute><FeatureGate featureKey="creator.team"><StudioTeam /></FeatureGate></ProtectedCreatorRoute>,
  studioProfile: <ProtectedCreatorRoute><FeatureGate featureKey="creator.profile"><StudioProfile /></FeatureGate></ProtectedCreatorRoute>,
  studioFanBlast: <ProtectedCreatorRoute><FeatureGate featureKey="creator.fan_blast"><StudioFanBlast /></FeatureGate></ProtectedCreatorRoute>,
  admin: <ProtectedAdminRoute><FeatureGate featureKey="admin.dashboard"><Dashboard /></FeatureGate></ProtectedAdminRoute>,
  adminUsers: <ProtectedAdminRoute><FeatureGate featureKey="admin.user_management"><Users /></FeatureGate></ProtectedAdminRoute>,
  adminScreenings: <ProtectedAdminRoute><FeatureGate featureKey="admin.content_management"><Screenings /></FeatureGate></ProtectedAdminRoute>,
  adminTickets: <ProtectedAdminRoute><FeatureGate featureKey="admin.content_management"><TicketManagement /></FeatureGate></ProtectedAdminRoute>,
  adminPromoCodes: <ProtectedAdminRoute><FeatureGate featureKey="admin.marketing"><PromoCodes /></FeatureGate></ProtectedAdminRoute>,
  adminSales: <ProtectedAdminRoute><FeatureGate featureKey="admin.finance"><ProducerDashboard /></FeatureGate></ProtectedAdminRoute>,
  adminPayouts: <ProtectedAdminRoute><FeatureGate featureKey="admin.finance"><Payouts /></FeatureGate></ProtectedAdminRoute>,
  adminGifts: <ProtectedAdminRoute><FeatureGate featureKey="admin.finance"><GiftCatalog /></FeatureGate></ProtectedAdminRoute>,
  adminSupport: <ProtectedAdminRoute><SupportAdmin /></ProtectedAdminRoute>,
  adminSupportKnowledgebase: <ProtectedAdminRoute><SupportKnowledgebase /></ProtectedAdminRoute>,
  adminGodmode: <ProtectedAdminRoute><Godmode /></ProtectedAdminRoute>,
  adminFilmmaker: <ProtectedAdminRoute><FeatureGate featureKey="admin.verification"><FilmmakerPortal /></FeatureGate></ProtectedAdminRoute>,
  adminFilmmakerApplications: <ProtectedAdminRoute><FeatureGate featureKey="admin.verification"><FilmmakerApplications /></FeatureGate></ProtectedAdminRoute>,
  adminStudioApplications: <ProtectedAdminRoute><FeatureGate featureKey="admin.verification"><StudioApplications /></FeatureGate></ProtectedAdminRoute>,
  adminPaymentGateways: <ProtectedAdminRoute><FeatureGate featureKey="admin.providers"><PaymentGatewaySettings /></FeatureGate></ProtectedAdminRoute>,
  adminEmail: <ProtectedAdminRoute><FeatureGate featureKey="admin.providers"><EmailSettings /></FeatureGate></ProtectedAdminRoute>,
  adminBranding: <ProtectedAdminRoute><FeatureGate featureKey="admin.branding"><WhiteLabel /></FeatureGate></ProtectedAdminRoute>,
  adminBrandProfiles: <ProtectedAdminRoute><FeatureGate featureKey="admin.branding"><BrandProfiles /></FeatureGate></ProtectedAdminRoute>,
  adminVerification: <ProtectedAdminRoute><FeatureGate featureKey="admin.branding"><PlatformTestEnvironment /></FeatureGate></ProtectedAdminRoute>,
  notFound: <NotFound />,
} satisfies Record<string, ReactNode>;

export type RoutePageKey = keyof typeof legacyRouteDefinitions;

export function getRoutePageElement(key: LegacyRouteKey) {
  return legacyRouteDefinitions[key];
}
