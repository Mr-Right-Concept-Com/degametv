import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Navigate } from '@/lib/routing/router-compat';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';

interface ProtectedAdminRouteProps {
  children: ReactNode;
}

export function ProtectedAdminRoute({ children }: ProtectedAdminRouteProps) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;
  const access = useQuery({
    queryKey: ['admin-access', userId],
    enabled: Boolean(userId) && !authLoading,
    staleTime: 30_000,
    queryFn: async () => {
      if (!userId) return false;
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .in('role', ['super_admin', 'platform_admin'])
        .limit(1);
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
  });

  if (authLoading || (userId && access.isPending)) {
    return <div className="min-h-screen flex items-center justify-center bg-background" role="status" aria-label="Checking administrator access"><Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden="true" /></div>;
  }

  if (!user) return <Navigate to="/auth" replace />;
  if (access.isError) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background px-6" role="alert">
        <section className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 text-center">
          <h1 className="text-lg font-semibold text-foreground">Administrator access could not be checked</h1>
          <p className="text-sm text-muted-foreground">
            The access service did not respond successfully. Your access has not been granted.
            Retry the check before continuing.
          </p>
          <button
            type="button"
            onClick={() => void access.refetch()}
            disabled={access.isFetching}
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
          >
            {access.isFetching ? 'Checking access…' : 'Retry access check'}
          </button>
        </section>
      </main>
    );
  }
  if (!access.data) return <Navigate to="/" replace />;
  return <>{children}</>;
}
