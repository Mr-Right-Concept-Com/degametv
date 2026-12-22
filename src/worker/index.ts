/**
 * DeGame Workers runtime entrypoint.
 *
 * This is intentionally a safe readiness shell, not a replacement for the
 * existing Nitro application/API. Domain routes must be migrated only after
 * route ownership, auth, CORS, rate limits and API contracts are reconciled.
 */
export interface DeGameWorkerEnv {
  DEGAME_RUNTIME: string;
  DEGAME_PUBLIC_ORIGIN: string;
  SUPABASE_URL: string;
  SUPABASE_JWT_ISSUER: string;
  DEGAME_HYPERDRIVE?: { connectionString: string };
  DEG​AME_OBJECTS?: unknown;
}

export default {
  async fetch(request: Request, env: DeGameWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/healthz") {
      return Response.json({
        service: "degame-api",
        runtime: env.DEGAME_RUNTIME,
        status: "ready",
        publicLive: "NO-GO",
        databaseConfigured: Boolean(env.DEGAME_HYPERDRIVE?.connectionString),
      }, { headers: { "cache-control": "no-store" } });
    }
    return new Response("DeGame Workers runtime foundation; application routes are not migrated.", {
      status: 501,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  },
};
