import type {
  RelayCredentialPort,
  SfuControlPort,
  SignalingTokenPort,
} from "../../lib/live/ports.js";
import {
  NativeRelayCredentialAdapter,
  NativeSignalingTokenAdapter,
  NativeSfuControlAdapter,
  createSupabaseNativeSignalingCallbacks,
  createSupabaseRelayAuthorization,
  type NativeMediaFetch,
  type UserScopedSupabaseLiveClient,
} from "./native-media-adapters.js";

export interface NativeLivePortOptions {
  mediaControlUrl: string;
  mediaControlSecret: string;
  signalingPrivateKeyPem: string;
  turnSharedSecret: string;
  turnUrls: string[];
  supabaseClient: UserScopedSupabaseLiveClient;
  fetcher?: NativeMediaFetch;
}

export interface NativeLivePortSet {
  sfuControl: SfuControlPort & Pick<NativeSfuControlAdapter, "removeParticipant" | "attestRoom">;
  signalingTokens: SignalingTokenPort;
  relayCredentials: RelayCredentialPort;
}

/**
 * Composes the DeGame Native primary adapters. The Supabase client must carry
 * the end-user JWT so live_authorize_signaling and live_audit_signaling_token
 * enforce auth.uid(); never pass a service-role client here.
 */
export function createNativeLivePortSet(options: NativeLivePortOptions): NativeLivePortSet {
  const signaling = createSupabaseNativeSignalingCallbacks(options.supabaseClient);
  const relayAuthorization = createSupabaseRelayAuthorization(options.supabaseClient);

  return {
    sfuControl: new NativeSfuControlAdapter({
      baseUrl: options.mediaControlUrl,
      controlSecret: options.mediaControlSecret,
      fetcher: options.fetcher,
    }),
    signalingTokens: new NativeSignalingTokenAdapter(
      options.signalingPrivateKeyPem,
      signaling.authorize,
      signaling.audit,
    ),
    relayCredentials: new NativeRelayCredentialAdapter(
      options.turnSharedSecret,
      options.turnUrls,
      relayAuthorization,
    ),
  };
}
