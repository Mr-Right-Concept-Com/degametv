# Supabase Advisor Review — 2026-12-24

**Project:** `dxijsbbdtwtbwdaajiyn`  
**Observed:** 2026-12-24 19:09 UTC+1  
**Mode:** Read-only inspection; no SQL mutations, migrations, policy changes or Auth setting changes.

## 1. Advisor snapshot

### Security

| Finding | Severity | Count | Initial disposition |
|---|---:|---:|---|
| RLS enabled, no policy | INFO | 28 | Inspect grants and intended service-role-only access. This is not automatically a public exposure. |
| Extension installed in `public` | WARN | 1 | `pg_net`; requires controlled extension-schema migration review, not an ad-hoc move. |
| GraphQL-visible to `anon` | WARN | 27 | Review each grant against public catalogue intent and RLS; GraphQL discoverability is not by itself proof of row disclosure. |
| GraphQL-visible to `authenticated` | WARN | 89 | Review least-privilege table grants and RLS for all account roles. |
| Anon can execute SECURITY DEFINER | WARN | 7 | Audit function bodies and data visibility; do not revoke blindly where public behavior is intentional. |
| Authenticated can execute SECURITY DEFINER | WARN | 70 | Audit role/ownership checks, arguments and search paths; do not assume `TO authenticated` alone is authorization. |
| Leaked password protection disabled | WARN | 1 | Auth configuration follow-up; not changed in this pass. |

The 28 no-policy findings include server-side tables such as `service_provider_bindings`, `service_provider_secret_versions`, `stream_provider_event_logs`, ledger tables and payment/webhook tables. Focused grants inspection showed `service_provider_bindings` and `service_provider_secret_versions` are not client-readable; these are expected service-side patterns pending a complete grants review.

### Performance

| Finding | Severity | Count | Initial disposition |
|---|---:|---:|---|
| Unindexed foreign keys | INFO | 93 | Review query plans/workload before adding indexes. |
| Auth RLS initplan | WARN | 14 | Evaluate replacing per-row `auth.*()` calls with scalar subqueries as recommended. |
| Unused indexes | INFO | 76 | Do not drop without a representative workload/retention review. |
| Multiple permissive policies | WARN | 90 | Review policy overlap and OR semantics for least privilege; preserve intentional admin/public access. |

### Health

No health advisor lints were returned at the observation time.

## 2. SECURITY DEFINER sample review

All seven anon-executable SECURITY DEFINER functions were identified:

- `get_content_support_feed`
- `get_event_contribution_feed`
- `get_event_contribution_leaderboard`
- `get_event_contribution_totals`
- `is_screening_seat_available`
- `is_super_admin`
- `resolve_release_domain`

Read-only function-body review of all seven found explicit public visibility / published-state constraints on contribution feeds, leaderboard/totals, seat availability and release-domain resolution. `is_super_admin` additionally requires a non-null `auth.uid()`, equality between the supplied ID and the caller, and a matching super-admin role. These samples did not reveal a clear unauthenticated privilege escalation, but the complete role/grant and data-flow review remains open.

Additional authenticated SECURITY DEFINER samples reviewed:

- `accept_page_invitation`: requires authenticated caller, matching invitation recipient, pending/unexpired invitation and non-archived Page.
- `admin_configure_service_provider_modes_with_priority`: requires caller to hold `super_admin`.
- `admin_list_tenants` and `admin_set_tenant_status`: require super-admin authorization and audit status changes.

The full 70-function set has not been reviewed function-by-function. Do not treat this sample as blanket approval.

## 3. Relevant exposure and product notes

- `public_content_catalog` is a view over `content` with `status='published'`; it joins only public/unlisted, non-archived Pages. The inspected support-feed and content contribution aggregate functions also require published content. Confirm this remains aligned if content visibility/lifecycle semantics are extended.
- `public_screenings_catalog` and `pages` are intentionally public discovery surfaces. Their GraphQL visibility must still be checked against the actual fields, grants and RLS.
- Live community tables are not in the current `supabase_realtime` publication; DeGame's live reaction overlay therefore polls committed rows rather than claiming a working Realtime subscription.
- No production policy, grant, extension, Auth setting, schema, function, data, payment, provider or secret was changed.

## 4. Ordered remediation queue

1. Complete the 70-function SECURITY DEFINER review, beginning with payment, wallet, payout, provider-admin, live authorization, creator publishing, Page membership and tenant functions.
2. Produce a table-by-table grant/RLS/GraphQL exposure matrix for all 27 anon and 89 authenticated objects; preserve deliberate public discovery while removing accidental broad grants.
3. Review the 28 RLS-enabled/no-policy objects against role grants and service-role-only intent; do not add broad policies.
4. Review the 90 multiple-permissive-policy findings for unintended policy OR paths.
5. Review the 14 RLS initplan warnings and 93 unindexed foreign keys using query plans and real workload.
6. Review the 76 unused indexes before any removal; include retention and infrequent-but-critical paths.
7. Schedule a controlled `pg_net` schema and leaked-password-protection remediation with explicit approval and regression evidence.

**Release impact:** This advisor snapshot is an additional T3/PG blocker. Public LIVE remains NO-GO; payments remain disabled. No production mutation was authorized or performed.
