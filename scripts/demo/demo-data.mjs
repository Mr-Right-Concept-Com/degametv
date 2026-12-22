#!/usr/bin/env node
// Demo data for previews. Every record this script creates carries a demo marker
// (fixed de300000-… ids, "[DEMO]" titles, demo- slugs/handles, DEMO- ticket codes,
// metadata.is_demo and is_demo user metadata) so `remove` deletes all of it in one step.
//
//   node scripts/demo/demo-data.mjs seed --logins-file <path>   create/refresh the demo set
//   node scripts/demo/demo-data.mjs remove                      delete every demo record
//
// Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment (server-side only).
// No payments are created: passes are complimentary (price 0, payment_method "complimentary").
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

const URL_ = (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!URL_ || !KEY) { console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required."); process.exit(1); }
const DOMAIN = process.env.DEMO_EMAIL_DOMAIN ?? "degame.tv";
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const id = (n) => `de300000-0000-4000-8000-${String(n).padStart(12, "0")}`;

async function call(method, path, body, extra = {}) {
  const res = await fetch(`${URL_}${path}`, { method, headers: { ...H, ...extra }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null; try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  if (!res.ok) throw new Error(`${method} ${path.split("?")[0]} -> ${res.status}: ${typeof json === "string" ? json : JSON.stringify(json)}`.slice(0, 600));
  return json;
}
const upsert = (table, rows, conflict = "id") => call("POST", `/rest/v1/${table}?on_conflict=${conflict}`, rows, { Prefer: "resolution=merge-duplicates,return=minimal" });
const del = async (table, filter) => {
  const rows = await call("DELETE", `/rest/v1/${table}?${filter}`, undefined, { Prefer: "return=representation" });
  console.log(`  removed ${Array.isArray(rows) ? rows.length : 0} from ${table}`);
};
const inList = (values) => `in.(${values.join(",")})`;

const ACCOUNTS = [
  { key: "viewer", email: `demo.viewer@${DOMAIN}`, name: "Demo Viewer (DEMO)" },
  { key: "admin", email: `demo.admin@${DOMAIN}`, name: "Demo Admin (DEMO)" },
  { key: "creator", email: `demo.creator@${DOMAIN}`, name: "Ada Demo (DEMO Creator)" },
  { key: "pageowner", email: `demo.pageowner@${DOMAIN}`, name: "Demo Page Owner (DEMO)" },
];

async function listDemoUsers() {
  const out = [];
  for (let page = 1; page < 20; page++) {
    const data = await call("GET", `/auth/v1/admin/users?page=${page}&per_page=200`);
    const users = data?.users ?? [];
    out.push(...users.filter((u) => u.user_metadata?.is_demo === true && ACCOUNTS.some((a) => a.email === u.email)));
    if (users.length < 200) break;
  }
  return out;
}

async function ensureUsers() {
  const existing = await listDemoUsers();
  const result = {};
  for (const account of ACCOUNTS) {
    const password = randomBytes(15).toString("base64url");
    const found = existing.find((u) => u.email === account.email);
    const payload = { email: account.email, password, email_confirm: true, ban_duration: "none", user_metadata: { full_name: account.name, is_demo: true } };
    const user = found
      ? await call("PUT", `/auth/v1/admin/users/${found.id}`, payload)
      : await call("POST", `/auth/v1/admin/users`, payload);
    result[account.key] = { id: user.id, email: account.email, password, name: account.name };
  }
  return result;
}

const days = (n, hour = 19) => { const d = new Date(Date.now() + n * 86400000); d.setUTCHours(hour, 0, 0, 0); return d.toISOString(); };
const img = (photo, w, h) => `https://images.unsplash.com/${photo}?w=${w}&h=${h}&fit=crop`;
const TENANT = "00000000-0000-0000-0000-000000000001";

async function seed(loginsFile) {
  if (!loginsFile) throw new Error("--logins-file <path> is required so passwords are never printed.");
  const users = await ensureUsers();
  console.log("accounts ready:", Object.values(users).map((u) => u.email).join(", "));

  await upsert("profiles", Object.values(users).map((u) => ({ user_id: u.id, email: u.email, full_name: u.name, display_name: u.name })), "user_id");
  const adminRoles = await call("GET", `/rest/v1/user_roles?user_id=eq.${users.admin.id}&role=eq.super_admin&select=id`);
  if (!adminRoles.length) await call("POST", `/rest/v1/user_roles`, { user_id: users.admin.id, role: "super_admin" }, { Prefer: "return=minimal" });

  await upsert("pages", [
    { id: id(101), handle: "demo-ada-creator", display_name: "[DEMO] Ada Demo", page_type: "other", owner_user_id: users.creator.id, visibility: "public", verification: "unverified", archived_at: null,
      description: "Demo Creator profile for preview testing. Not a real creator.", logo_url: img("photo-1524504388940-b1c1722653e1", 400, 400), cover_url: img("photo-1485846234645-a62644f84728", 1600, 600) },
    { id: id(102), handle: "demo-studios", display_name: "[DEMO] DeGame Demo Studios", page_type: "studio", owner_user_id: users.pageowner.id, visibility: "public", verification: "unverified", archived_at: null,
      description: "Demo organization Page for preview testing. Not a real company.", logo_url: img("photo-1522202176988-66273c2fd55f", 400, 400), cover_url: img("photo-1489599849927-2ee91cede3ba", 1600, 600) },
  ]);

  const items = [
    { n: 1, slug: "demo-lagos-after-dark", title: "[DEMO] Lagos After Dark", owner: users.creator.id, type: "film", when: days(5), photo: "photo-1489599849927-2ee91cede3ba", duration: 118,
      description: "Demo film premiere. A night-shift driver uncovers a secret that could change Lagos forever.", pricing: { nigeria: 5000, international: 15 } },
    { n: 2, slug: "demo-the-last-masquerade", title: "[DEMO] The Last Masquerade", owner: users.pageowner.id, type: "film", when: days(12, 20), photo: "photo-1485846234645-a62644f84728", duration: 132,
      description: "Demo film premiere. A village festival hides a rivalry three generations old.", pricing: { nigeria: 7000, international: 20 } },
    { n: 3, slug: "demo-afrobeats-live-session", title: "[DEMO] Afrobeats Live Session", owner: users.pageowner.id, type: "live", when: days(3, 18), photo: "photo-1470229722913-7c0e2dbbafd3", duration: 90,
      description: "Demo live event with free admission, so a complimentary pass can be claimed without any payment.", pricing: { nigeria: 0, international: 0 }, live: { ngn: 0, usd: 0 } },
    { n: 4, slug: "demo-comedy-night-live", title: "[DEMO] Comedy Night Live", owner: users.creator.id, type: "live", when: days(9, 20), photo: "photo-1501281668745-f7f57925c3b4", duration: 100,
      description: "Demo ticketed live event. Shows ticket prices; paid checkout stays off while no payment provider is enabled.", pricing: { nigeria: 3000, international: 10 }, live: { ngn: 3000, usd: 10 } },
    { n: 5, slug: "demo-homecoming", title: "[DEMO] Homecoming", owner: users.creator.id, type: "film", when: days(-10), photo: "photo-1516450360452-9312f5e86fc7", duration: 104,
      description: "Demo past premiere, used for the sample pass in the viewer dashboard.", pricing: { nigeria: 4000, international: 12 } },
  ];

  await upsert("content", items.map((i) => ({
    id: id(200 + i.n), tenant_id: TENANT, creator_id: i.owner, title: i.title, slug: i.slug, description: i.description,
    type: i.type === "live" ? "live" : "movie", status: "published", poster_url: img(i.photo, 800, 1200), banner_url: img(i.photo, 1920, 1080),
    duration: i.duration * 60, release_date: i.when.slice(0, 10), genres: ["Demo"], monetization: "free", price: 0, metadata: { is_demo: true },
  })));
  await upsert("screenings", items.map((i) => ({
    id: id(300 + i.n), tenant_id: TENANT, content_id: id(200 + i.n), title: i.title, slug: i.slug, description: i.description,
    poster_url: img(i.photo, 800, 1200), banner_url: img(i.photo, 1920, 1080), release_date: i.when, screening_date: i.when, duration: i.duration,
    location_pricing: i.pricing, status: "published", event_type: i.type, lifecycle: "upcoming", age_rating: "PG-13",
    live_price_ngn: i.live ? i.live.ngn : null, live_price_usd: i.live ? i.live.usd : null, event_visibility: "public", invite_only: false, metadata: { is_demo: true },
  })));
  await upsert("live_streams", items.filter((i) => i.type === "live").map((i) => ({
    id: id(400 + i.n), tenant_id: TENANT, creator_id: i.owner, title: i.title, description: i.description, thumbnail_url: img(i.photo, 800, 450), banner_url: img(i.photo, 1920, 1080),
    status: "scheduled", scheduled_start: i.when, is_ticketed: i.live.ngn > 0, ticket_price: i.live.ngn, currency: "NGN", screening_id: id(300 + i.n),
    metadata: { is_demo: true, screening_id: id(300 + i.n) },
  })));

  const existingPasses = await call("GET", `/rest/v1/screening_tickets?ticket_code=like.DEMO-*&select=id`);
  if (!existingPasses.length) {
    await call("POST", `/rest/v1/screening_tickets`, [1, 5].map((n, index) => ({
      id: id(500 + n), tenant_id: TENANT, screening_id: id(300 + n), user_id: users.viewer.id, email: users.viewer.email,
      ticket_code: `DEMO-PASS-${index + 1}`, watch_code: `DEMO-WATCH-${randomBytes(9).toString("hex")}`, location: "nigeria", price: 0, currency: "NGN",
      payment_status: "completed", payment_method: "complimentary", payment_reference: `DEMO-COMP-${index + 1}`, expires_at: days(90), ticket_kind: "live",
    })), { Prefer: "return=minimal" });
  }

  const lines = [
    "DeGame DEMO sign-in details (preview testing only — remove before launch)",
    `Generated: ${new Date().toISOString()}`, "",
    ...Object.entries(users).flatMap(([key, u]) => [`${key.toUpperCase()}`, `  email:    ${u.email}`, `  password: ${u.password}`, ""]),
    "Remove everything: node scripts/demo/demo-data.mjs remove",
  ];
  writeFileSync(loginsFile, lines.join("\n"), { mode: 0o600 });
  console.log(`demo set ready; sign-in details written to ${loginsFile}`);
}

async function remove() {
  const users = await listDemoUsers();
  const userIds = users.map((u) => u.id);
  const screenings = (await call("GET", `/rest/v1/screenings?slug=like.demo-*&select=id`)).map((r) => r.id);
  const contents = (await call("GET", `/rest/v1/content?slug=like.demo-*&select=id`)).map((r) => r.id);
  const streams = (await call("GET", `/rest/v1/live_streams?metadata->>is_demo=eq.true&select=id`)).map((r) => r.id);
  const pages = (await call("GET", `/rest/v1/pages?handle=like.demo-*&select=id`)).map((r) => r.id);
  const failures = [];
  const step = async (table, filter) => { try { await del(table, filter); } catch (e) { failures.push(e.message); console.error("  FAILED", e.message); } };
  if (streams.length) await step("tickets", `stream_id=${inList(streams)}`);
  if (userIds.length) await step("tickets", `user_id=${inList(userIds)}`);
  await step("screening_tickets", "ticket_code=like.DEMO-*");
  if (screenings.length) await step("screening_tickets", `screening_id=${inList(screenings)}`);
  if (userIds.length) { await step("screening_tickets", `user_id=${inList(userIds)}`); await step("follows", `follower_user_id=${inList(userIds)}`); await step("watch_history", `user_id=${inList(userIds)}`); }
  if (pages.length) { await step("follows", `page_id=${inList(pages)}`); await step("page_storefronts", `page_id=${inList(pages)}`); }
  if (streams.length) await step("live_streams", `id=${inList(streams)}`);
  if (screenings.length) await step("screenings", `id=${inList(screenings)}`);
  if (contents.length) { await step("creator_content_lifecycle_audit", `content_id=${inList(contents)}`); await step("content", `id=${inList(contents)}`); }
  // Pages are never hard-deleted by the platform (the last-owner guard keeps their history), so the
  // cleanup archives and hides them and locks their owner accounts instead of bypassing that guard.
  let lockedOwners = [];
  if (pages.length) {
    try {
      const archived = await call("PATCH", `/rest/v1/pages?id=${inList(pages)}`, { archived_at: new Date().toISOString(), visibility: "private" }, { Prefer: "return=representation" });
      lockedOwners = archived.map((p) => p.owner_user_id);
      console.log(`  archived and hid ${archived.length} demo Pages`);
    } catch (e) { failures.push(e.message); console.error("  FAILED", e.message); }
  }
  for (const user of users) {
    try {
      if (lockedOwners.includes(user.id)) {
        await call("PUT", `/auth/v1/admin/users/${user.id}`, { ban_duration: "876000h", password: randomBytes(24).toString("base64url") });
        console.log(`  locked account ${user.email} (owns an archived demo Page)`);
      } else { await call("DELETE", `/auth/v1/admin/users/${user.id}`); console.log(`  removed account ${user.email}`); }
    } catch (e) { failures.push(e.message); console.error("  FAILED", e.message); }
  }
  if (failures.length) { console.error(`${failures.length} step(s) failed; demo data is NOT fully removed.`); process.exit(1); }
  console.log(lockedOwners.length ? "demo data removed; demo Pages archived and their owner accounts locked (see docs/demo/DEMO_DATA.md)." : "all demo data removed.");
}

const [command, ...rest] = process.argv.slice(2);
const flag = rest.indexOf("--logins-file");
try {
  if (command === "seed") await seed(flag >= 0 ? rest[flag + 1] : undefined);
  else if (command === "remove") await remove();
  else { console.error("usage: demo-data.mjs seed --logins-file <path> | remove"); process.exit(1); }
} catch (error) { console.error(error instanceof Error ? error.message : error); process.exit(1); }
