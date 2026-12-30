import type { VaultSecretKind } from "./central-vault";

export interface ProviderCredentialResolver {
  resolve(capability: string, providerKey: string, secretKind: VaultSecretKind): Promise<{ secret: string; version: number } | null>;
}
/** Runtime email credential lookup. Provider choice is metadata; credentials never enter browser code. */
export async function resolveEmailSendingCredential(
  vault: ProviderCredentialResolver,
  activeProviderKey: string,
  secretKind: VaultSecretKind,
): Promise<{ apiKey: string; version: number } | null> {
  const result = await vault.resolve("email", activeProviderKey, secretKind);
  return result ? { apiKey: result.secret, version: result.version } : null;
}
