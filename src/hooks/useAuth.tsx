import { useState, useEffect, createContext, useContext, startTransition, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { buildAuthCallbackUrl } from '@/lib/auth-redirect';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName?: string, emailRedirectTo?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let authEventReceived = false;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      authEventReceived = true;
      if (!mounted) return;
      const applySession = () => {
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
        setLoading(false);
      };
      // The initial Supabase session event can arrive while route-level lazy
      // Suspense boundaries are still hydrating. Defer only that bootstrap
      // update so it cannot force those boundaries into client rendering.
      if (event === 'INITIAL_SESSION') startTransition(applySession);
      else applySession();
    });

    // Bound initial session restoration so protected routes cannot remain
    // indefinitely in a loading state when browser storage is unavailable.
    let initializationSettled = false;
    const initializationTimeout = window.setTimeout(() => {
      if (!mounted || authEventReceived || initializationSettled) return;
      initializationSettled = true;
      startTransition(() => {
        setSession(null);
        setUser(null);
        setLoading(false);
      });
    }, 5_000);

    void supabase.auth.getSession()
      .then(({ data: { session: currentSession } }) => {
        if (!mounted || authEventReceived || initializationSettled) return;
        initializationSettled = true;
        window.clearTimeout(initializationTimeout);
        startTransition(() => {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          setLoading(false);
        });
      })
      .catch(() => {
        if (!mounted || authEventReceived || initializationSettled) return;
        initializationSettled = true;
        window.clearTimeout(initializationTimeout);
        startTransition(() => {
          setSession(null);
          setUser(null);
          setLoading(false);
        });
      });

    return () => {
      mounted = false;
      window.clearTimeout(initializationTimeout);
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string, fullName?: string, emailRedirectTo?: string) => {
    const redirectUrl = emailRedirectTo ?? buildAuthCallbackUrl("/auth", "/start", import.meta.env.VITE_AUTH_CALLBACK_ORIGIN, window.location.origin);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { full_name: fullName }
      }
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}