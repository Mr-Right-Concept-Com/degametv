import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Navigate } from '@/lib/routing/router-compat';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';

export function ProtectedGodmodeRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const userId = user?.id;
  const access = useQuery({
    queryKey: ['godmode-access', userId],
    enabled: Boolean(userId) && !loading,
    staleTime: 30_000,
    queryFn: async () => {
      if (!userId) return false;
      const { data, error } = await supabase.from('user_roles').select('role')
        .eq('user_id', userId).eq('role', 'super_admin').limit(1);
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
  });

  if (loading || (userId && access.isPending)) return <div className="flex min-h-[35vh] items-center justify-center" role="status" aria-label="Checking privileged access"><Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" /></div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (access.isError || !access.data) return <Navigate to="/admin" replace />;
  return <>{children}</>;
}
