import test from 'node:test';
import assert from 'node:assert/strict';
import { vaultDataPlaneSelfTestSuccessSchema, vaultDiagnosticsSchema, vaultSelfTestSuccessSchema } from './providerVaultContracts';

test('Central Vault diagnostics accepts the Worker readiness contract', () => {
  const result = vaultDiagnosticsSchema.safeParse({
    secretStoreAdapter: 'cloudflare_kv',
    secretStoreConfigured: 'PRESENT',
    encryptionKey: 'PRESENT',
  });
  assert.equal(result.success, true);
});

test('Central Vault diagnostics rejects incomplete or fabricated readiness', () => {
  assert.equal(vaultDiagnosticsSchema.safeParse({
    secretStoreAdapter: 'cloudflare_kv',
    secretStoreConfigured: 'UNKNOWN',
    encryptionKey: 'PRESENT',
  }).success, false);
  assert.equal(vaultDiagnosticsSchema.safeParse({ secretStoreConfigured: 'PRESENT' }).success, false);
});

test('Central Vault self-test requires round-trip and cleanup confirmation', () => {
  assert.equal(vaultSelfTestSuccessSchema.safeParse({
    ok: true,
    adapter: 'cloudflare_kv',
    roundTrip: true,
    cleanup: 'completed',
  }).success, true);
  assert.equal(vaultSelfTestSuccessSchema.safeParse({
    ok: true,
    adapter: 'cloudflare_kv',
    roundTrip: true,
    cleanup: 'pending',
  }).success, false);
  assert.equal(vaultSelfTestSuccessSchema.safeParse({ ok: true, roundTrip: true, cleanup: 'completed' }).success, false);
});

test('Supabase data-plane Vault self-test requires signed save, resolve, revoke and cleanup', () => {
  const success = {
    success: true,
    stages: { save: true, resolve: true, revoke: true, cleanup: true },
  };
  assert.equal(vaultDataPlaneSelfTestSuccessSchema.safeParse(success).success, true);
  assert.equal(vaultDataPlaneSelfTestSuccessSchema.safeParse({
    ...success,
    stages: { ...success.stages, revoke: false },
  }).success, false);
  assert.equal(vaultDataPlaneSelfTestSuccessSchema.safeParse({
    ...success,
    stages: { ...success.stages, cleanup: false },
  }).success, false);
  assert.equal(vaultDataPlaneSelfTestSuccessSchema.safeParse({ success: true, stages: {} }).success, false);
});
