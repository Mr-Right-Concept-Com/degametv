import type { Session } from "@supabase/supabase-js";

import { useEffect, useState } from "react";

import { supabase } from "../integrations/supabase/client";
import { unregisterPushDevice } from "./os/push-registration";

export async function getAccessToken(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session?.access_token ?? null;
}

export interface SessionState {
  session: Session | null;
  loading: boolean;
  error: Error | null;
}

/**
 * One authoritative session subscription shared by native screens.
 * The initial read and auth events can race; subscription is installed first,
 * and the initial snapshot is ignored if an auth event has already arrived.
 */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({
    session: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    let observedAuthEvent = false;

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      observedAuthEvent = true;
      if (active) setState({ session, loading: false, error: null });
    });

    void supabase.auth.getSession().then(
      ({ data, error }) => {
        if (!active || observedAuthEvent) return;
        setState({
          session: data.session,
          loading: false,
          error: error ?? null,
        });
      },
      (cause: unknown) => {
        if (!active || observedAuthEvent) return;
        setState({
          session: null,
          loading: false,
          error: cause instanceof Error ? cause : new Error("Unable to restore your session."),
        });
      },
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return state;
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signUp(email: string, password: string, fullName?: string): Promise<void> {
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: fullName?.trim() ? { data: { full_name: fullName.trim() } } : undefined,
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  // Do not detach the account while its device token remains registered to it.
  // The caller stays signed in and can retry when the revocation endpoint is reachable.
  await unregisterPushDevice();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
