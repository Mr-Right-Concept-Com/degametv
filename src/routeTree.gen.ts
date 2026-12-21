²×hº×.¶Ø^•«-ãM4¡ÿ;ç¯Ê×¬e: typeof StudioTeamRoute
  StudioIndexRoute: typeof StudioIndexRoute
}

const StudioRouteRouteChildren: StudioRouteRouteChildren = {
  StudioAnalyticsRouteRoute: StudioAnalyticsRouteRouteWithChildren,
  StudioLiveRouteRoute: StudioLiveRouteRouteWithChildren,
  StudioCreateRoute: StudioCreateRoute,
  StudioEarningsRoute: StudioEarningsRoute,
  StudioFanBlastRoute: StudioFanBlastRoute,
  StudioMembershipRoute: StudioMembershipRoute,
  StudioMoviesRoute: StudioMoviesRoute,
  StudioPageRoute: StudioPageRoute,
  StudioProfileRoute: StudioProfileRoute,
  StudioScreeningsRoute: StudioScreeningsRoute,
  StudioSubmitRoute: StudioSubmitRoute,
  StudioTeamRoute: StudioTeamRoute,
  StudioIndexRoute: StudioIndexRoute,
}

const StudioRouteRouteWithChildren = StudioRouteRoute._addFileChildren(
  StudioRouteRouteChildren,
)

interface SupportRouteRouteChildren {
  SupportAgentRoute: typeof SupportAgentRoute
  SupportIndexRoute: typeof SupportIndexRoute
}

const SupportRouteRouteChildren: SupportRouteRouteChildren = {
  SupportAgentRoute: SupportAgentRoute,
  SupportIndexRoute: SupportIndexRoute,
}

const SupportRouteRouteWithChildren = SupportRouteRoute._addFileChildren(
  SupportRouteRouteChildren,
)

const rootRouteChildren: RootRouteChildren = {
  IndexRoute: IndexRoute,
  AdminRouteRoute: AdminRouteRouteWithChildren,
  CinemaRouteRoute: CinemaRouteRouteWithChildren,
  EventInviteRouteRoute: EventInviteRouteRouteWithChildren,
  LiveRouteRoute: LiveRouteRouteWithChildren,
  StudioRouteRoute: StudioRouteRouteWithChildren,
  SupportRouteRoute: SupportRouteRouteWithChildren,
  SplatRoute: SplatRoute,
  ApplyFilmmakerRoute: ApplyFilmmakerRoute,
  AuthRoute: AuthRoute,
  ContactRoute: ContactRoute,
  DashboardRoute: DashboardRoute,
  FaqRoute: FaqRoute,
  FilmmakerRoute: FilmmakerRoute,
  PrivacyRoute: PrivacyRoute,
  ProducersRoute: ProducersRoute,
  ProductionRoute: ProductionRoute,
  RefundPolicyRoute: RefundPolicyRoute,
  ResetPasswordRoute: ResetPasswordRoute,
  StartRoute: StartRoute,
  TermsRoute: TermsRoute,
  BuySlugRoute: BuySlugRoute,
  ContentIdRoute: ContentIdRoute,
  CreatorSlugRoute: CreatorSlugRoute,
  CreatorOnboardingRoute: CreatorOnboardingRoute,
  InvitedScreeningIdRoute: InvitedScreeningIdRoute,
  MovieSlugRoute: MovieSlugRoute,
  PaymentReturnRoute: PaymentReturnRoute,
  WatchWatchCodeRoute: WatchWatchCodeRoute,
  ApiPublicAccountRoute: ApiPublicAccountRoute,
  ApiPublicPassesRoute: ApiPublicPassesRoute,
  ApiPublicVersionRoute: ApiPublicVersionRoute,
  ApiPublicWalletRoute: ApiPublicWalletRoute,
  ApiPublicWhatsOnRoute: ApiPublicWhatsOnRoute,
  ApiPublicEventsIdRoute: ApiPublicEventsIdRoute,
}
export const routeTree = rootRouteImport
  ._addFileChildren(rootRouteChildren)
  ._addFileTypes<FileRouteTypes>()

import type { getRouter } from './router.tsx'
import type { createStart } from '@tanstack/react-start'
declare module '@tanstack/react-start' {
  interface Register {
    ssr: true
    router: Awaited<ReturnType<typeof getRouter>>
  }
}
