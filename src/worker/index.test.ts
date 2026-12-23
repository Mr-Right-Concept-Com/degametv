import assert from "node:assert/strict";
import test from "node:test";
import { createDeGameWorker, type DeGameWorkerEnv } from "./index";
import type { DataAccessPort, PgTransaction, VerifiedSupabaseIdentity } from "../server/platform/postgres-data-access";

const env: DeGameWorkerEnv = {
  DEGAME_RUNTIME: "cloudflare-workers",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_JWT_ISSUER: "https://example.supabase.co/auth/v1",
  DEGAME_DB_DIAGNOSTICS_ENABLED: "true",
  DEGAME_HYPERDRIVE: { connectionString: "postgres://user:pass@example.test:5432/postgres" },
};

function identity(): VerifiedSupabaseIdentity {
  return {
    subject: "user-123",
    role: "authenticated",
    claims: { sub: "user-123", role: "authenticated" },
  };
}

function accessWith(row: { database_role: string; user_id: string | null }): DataAccessPort {
  return {
    async withPublicTransaction<T>(operation: (transaction: PgTransaction) => Promise<T>): Promise<T> {
      const transaction: PgTransaction = {
        async query<Row>() { return { rows: [row as Row], rowCount: 1 }; },
      };
      return operation(transaction);
    },
    async withUserTransaction<T>(
      _token: string,
      operation: (transaction: PgTransaction, identity: VerifiedSupabaseIdentity) => Promise<T>,
    ): Promise<T> {
      const transaction: PgTransaction = {
        async query<Row>() {
          return { rows: [row as Row], rowCount: 1 };
        },
      };
      return operation(transaction, identity()¶»§q«^