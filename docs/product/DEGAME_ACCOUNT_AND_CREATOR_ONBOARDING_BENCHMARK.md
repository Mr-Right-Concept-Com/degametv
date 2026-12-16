# DeGame Account, Sign-in and Creator Onboarding Benchmark

**Date:** 2026-12-16  
**Reference platforms:** Twitch and KICK  
**Purpose:** Adapt proven account-entry and creator activation patterns to DeGame without copying proprietary UI or creating duplicate identity, wallet, verification or provider systems.

## 1. Reference research

### Twitch account creation and access

Twitch supports email or phone signup, username selection, password, date of birth and contact verification. Its documented signup flow sends a six-digit verification code by SMS or email. Social signup options include Google, Apple and Amazon; social signup still requires a Twitch username and date of birth. Twitch also emphasizes Terms of Service and Community Guidelines acceptance, and directs users who cannot access an existing account to account recovery rather than creating duplicates.

For creators, Twitch separates ordinary account creation from monetization onboarding. A new account can build a channel and stream; monetization setup is completed later from Creator Dashboard → Monetization → Setup. Twitch's getting-started guidance emphasizes profile setup, moderation, streaming software, alerts/emotes, testing, promotion and then going live. Channel-page guidance includes profile image/banner, bio, social links, schedule, trailer and info panels.

### KICK account creation and access

KICK's current streamer checklist begins with account creation, username selection, email verification, enabling two-factor authentication and updating the profile with a picture, About section and social links. KICK's help material describes password recovery and login troubleshooting separately from new-account creation. Its mobile Go Live app uses existing KICK credentials, supports Google/Apple sign-in in that app, and prompts for 2FA where enabled.

KICK's creator activation is presented as a practical checklist rather than a long mandatory gate: choose a niche and category, identify an audience, prepare a reliable device/microphone/camera/network and streaming software, brand the channel, configure layout and moderation, plan title/category/content labels and schedule, test, promote, go live, review the VOD and analytics, and plan the next stream. It explicitly tells beginners not to worry about Partner status, expensive equipment, large audience numbers or perfect overlays at the beginning.

## 2. Patterns DeGame should adopt

1. **One account first, role choice second.** Every person starts with one DeGame identity. Watching, following, chatting and ticket ownership must not require creator approval.
2. **Email verification and account recovery are first-class.** Signup confirmation, resend confirmation, forgot password, reset password and safe return-to-destination behavior should be obvious.
3. **Profile setup before creator application.** Let people establish their public identity and discover the platform before asking for legal, tax or payout information.
4. **Progressive creator onboarding.** Keep creator activation resumable and break it into understandable steps instead of presenting a single intimidating form.
5. **Readiness before going live.** Explain niche/content type, channel branding, moderation, broadcast method, stream metadata and test-stream checks.
6. **Monetization after qualification / when needed.** Collect sensitive payout and tax information only at the appropriate monetization or verification gate, using existing secure server/Vault contracts.
7. **Post-first-stream loop.** Give creators a replay/highlight review, analytics, audience follow-up and next-stream scheduling path.
8. **Security by default.** Encourage verified email and 2FA. Do not claim 2FA is enabled unless the configured identity provider actually enforces or confirms it.
9. **Never strand users.** Preserve a protected destination through sign-in; recover an existing account instead of prompting a second signup.
10. **Optional pathways.** A viewer can skip creator setup; a creator can return later and resume.

## 3. DeGame canonical journey

### A. Account entry

- Sign up: name, email, password, password confirmation and acceptance of the current Terms and Privacy Policy.
- Verify email using the existing Supabase Auth confirmation flow.
- Resend confirmation from the signup confirmation state.
- Sign in with email/password; show/hide password; forgot-password and reset-password paths.
- Preserve a safe internal destination when protected routes redirect to sign-in.
- Additional social methods must only be shown after the corresponding identity provider is configured and tested. Do not show dead/disabled buttons or imply Google/Apple/Amazon support where it is not enabled.
- Date-of-birth capture and age-gating policy require an explicit DeGame legal/product decision and a verified enforcement contract. Do not collect a new sensitive field solely to imitate another platform.

### B. First-session profile

- Display name and profile image.
- Public handle/URL only after the canonical handle availability and uniqueness contract is confirmed.
- Short bio and optional social links.
- Community and safety expectations.
- Notification and privacy preferences.
- Save progress and allow later completion.

### C. Choose what to do

Present three clear, non-exclusive paths:
- **Watch:** discover films, events and live rooms; follow creators; manage tickets and memberships.
- **Create:** start as an individual creator, filmmaker, streamer or event producer.
- **Organize:** apply as a Studio / production company / media organization and invite a team when approved.

Do not create separate user accounts for these paths. Organization identity and Page ownership must layer onto the existing authenticated person and Studio/team infrastructure.

### D. Creator readiness

A resumable checklist should cover:
1. Creator identity: individual, studio or production business.
2. Content focus: film/series, live, events/premieres, or a combination.
3. Audience and community: who the creator serves and what viewers should expect.
4. Channel branding: display name, image, banner, bio, social links and optional trailer.
5. Safety: community rules, moderation plan, content classification and rights declaration.
6. Broadcast readiness: supported device/software path, microphone/camera, network check and provider-adapter status.
7. First event/stream: title, category, schedule, content labels and access/ticketing choice.
8. Test: private/test broadcast where the active provider supports it; verify audio/video/chat before public launch.
9. Launch: promote the scheduled stream/event and go live.
10. Aftercare: replay/VOD review, clips/highlights, analytics and next scheduled session.

### E. Verification and monetization gates

- Reuse existing KYC/KYB, creator applications, Studio approval, moderation and admin review.
- Keep identity/business verification separate from ordinary viewer signup.
- Keep legal seller identity visible where required for checkout.
- Reuse the existing Vault boundary for bank/tax data. Never persist raw payout identifiers in browser state or ordinary profile metadata.
- Reuse the existing wallet ledger and payout system. No second wallet.
- Monetization/commission/payout eligibility must come from existing server-side policy and registries; do not hardcode thresholds or promise payouts before qualification.
- Where the current CreatorOnboarding form collects KYB or payout details, do not remove or bypass server requirements in a frontend-only change. Refactor timing only after the backend contract and compliance requirements are verified.

## 4. Current DeGame implementation checkpoint

This slice updates the existing account-entry path rather than replacing Supabase Auth:

- Signup now includes password confirmation and a required Terms/Privacy checkbox in the interface. This is a UI gate only; a durable server-side consent audit record is not yet implemented and must not be claimed.
- Signup success displays an email-verification state and supports resending the confirmation email.
- New members land on a protected `/start` hub after verification. It offers Watch, Make films, Broadcast live, Host events and Build an organization pathways without creating separate accounts.
- Each creator pathway enters the existing Creator/Studio onboarding route with a role-specific heading; the organization path preselects the existing Studio account type. Existing KYC/KYB, application review and permission gates remain in force.
- The email confirmation redirect can return to the originally requested internal route.
- Protected routes preserve the destination when sending an anonymous user to sign-in.
- Creator onboarding now exposes a journey checklist based on existing account verification, KYC/KYB references and creator application status. Unfinished form entries are not persisted yet.
- The existing creator application, KYC/KYB, Studio membership, team and payout flows remain the canonical backend workflows.
- Social login remains intentionally absent until an identity provider is configured and verified.
- No new database tables, auth providers, wallets or live database changes are introduced.

**Remaining work / constraints:** first-session profile and checklist form progress are not yet persisted; the Terms/Privacy checkbox is still a UI-only gate without a durable server-side consent audit; role paths currently converge on the existing Creator/Studio application contract rather than separate role-specific backend workflows. Do not claim broadcaster/event organizer/organization provisioning is complete until the relevant server-side contracts, permissions and authenticated E2E tests are verified. Fix the existing migration/CI baseline before schema changes. The next implementation slice is to persist profile/progress against confirmed contracts, add the consent audit, and finish authenticated lifecycle coverage. Keep the creator application and monetization/verification gates distinct from viewer signup.

## 5. Official reference material

- Twitch account creation: https://help.twitch.tv/s/article/creating-an-account-with-twitch
- Twitch getting started: https://help.twitch.tv/s/article/getting-started-on-twitch
- Twitch monetization / creator onboarding: https://help.twitch.tv/s/article/streamer-benefits
- Twitch channel page setup: https://help.twitch.tv/s/article/channel-page-setup
- Twitch Creator Camp: https://www.twitch.tv/creatorcamp/en/
- KICK streamer getting-started checklist: https://help.kick.com/en/articles/14994692-getting-started-as-a-streamer-a-beginner-s-checklist
- KICK getting-started help collection: https://help.kick.com/en/collections/3941859-getting-started
- KICK two-factor authentication: https://help.kick.com/en/articles/7120898-how-to-enable-two-factor-authentication
- KICK login troubleshooting: https://help.kick.com/en/articles/14994261-i-cannot-log-in-to-my-kick-account
- KICK Go Live app sign-in and broadcast setup: https://help.kick.com/en/articles/15159836-getting-started-with-the-kick-go-live-app
