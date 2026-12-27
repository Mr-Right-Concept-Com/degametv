import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from '@/lib/routing/router-compat';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';

export function ProtectedGodmodeRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    if (loading) return () => { active = false; };
    if (!user?.id) {
      setAuthorized(false);
      setChecking(false);
      return () => { active = false; };
    }

    setChecking(true);
    void supabase.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'super_admin').limit(1)
      .then(({ data, error }) => {
        if (!active) return;
        setAuthorized(!error && (data?.length ?? 0) > 0);
        setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        setAuthorized(false);
        setChecking(false);
      });

    return () => { active = false; };
  }, [loading, user?.id]);

  if (loading || checking) return <div className="flex min-h-[35vh] items-center justify-center" role="status" aria-label="Checking privileged access"><Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" /></div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!authorized) return <Navigate to="/admin" replace />;
  return <>{children}</>;
}
