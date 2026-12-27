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
  if (access.isError || !access.data) return <Navigate to="/" replace />;
  return <>{children}</>;
}
