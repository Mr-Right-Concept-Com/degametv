import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from "@/lib/routing/router-compat";
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { invokeFn } from '@/lib/invokeFn';
import { hasStudioCapability, type StudioCapability, type StudioTeamRole } from '../../../supabase/functions/_shared/creator-team-permissions';
import { Loader2 } from 'lucide-react';

type CreatorAccess = 'checking' | 'allowed' | 'apply' | 'denied' | 'signin' | 'error';
type AccessIdentity = { userId: string | null; pathname: string };

const ROUTE_CAPABILITIES: Array<{ matches: (path: string) => boolean; capability: StudioCapability }> = [
  { matches: path => path === '/studio/team', capability: 'manage_team' },
  { matches: path => path === '/studio/earnings', capability: 'view_finance' },
  { matches: path => path === '/studio/live/manage', capability: 'operate_live' },
  { matches: path => path === '/studio/analytics' || path.startsWith('/studio/analytics/'), capability: 'view_analytics' },
  { matches: path => path === '/studio/fan-blast', capability: 'manage_promotions' },
  { matches: path => path === '/studio/create' || path === '/studio/movies' || path === '/studio/screenings', capability: 'manage_content' },
];

function requiredCapability(path: string): StudioCapability | null {
  return ROUTE_CAPABILITIES.find(route => route.matches(path))?.capability ?? null;
}

export function ProtectedCreatorRoute({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;
  const location = useLocation();
  const [access, setAccess] = useState<CreatorAccess>('checking');
  const [accessIdentity, setAccessIdentity] = useState<AccessIdentity | null>(null);

  useEffect(() => {
    let active = true;
    const identity: AccessIdentity = { userId: userId ?? null, pathname: location.pathname };

    if (authLoading) {
      setAccess('checking');
      setAccessIdentity(null);
      return () => { active = false; };
    }

    if (!userId) {
      setAccess('signin');
      setAccessIdentity(identity);
      return () => { active = false; };
    }

    setAccess('checking');
    setAccessIdentity(null);
    const resolveAccess = (next: CreatorAccess) => {
      if (!active) return;
      setAccess(next);
      setAccessIdentity(identity);
    };

    const verify = async () => {
      try {
        const { data: roles, error: roleError } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', userId)
          .in('role', ['creator', 'super_admin', 'platform_admin']);

        if (roleError) throw roleError;
        const roleSet = new Set((roles ?? []).map(row => row.role));
        if (roleSet.has('super_admin') || roleSet.has('platform_admin')) {
          resolveAccess('allowed');
          return;
        }

        const membershipAccess = await invokeFn<{
          studios: Array<{ id: string; status: string; role: string | null; isOwner: boolean }>;
        }>('creator-onboarding', { action: 'list_my_studios' });

        if (!membershipAccess.ok) throw new Error(membershipAccess.error ?? 'Studio access could not be verified.');
        const approvedStudio = (membershipAccess.data?.studios ?? []).find(studio => studio.status === 'approved');
        if (!approvedStudio) {
          resolveAccess('apply');
          return;
        }

        // An approved Studio membership grants entry only to capabilities explicitly
        // assigned to that role. Unknown routes remain available to approved members
        // until their own action-level server authorization is evaluated.
        const capability = requiredCapability(location.pathname);
        const role = (approvedStudio.isOwner ? 'OWNER' : approvedStudio.role) as StudioTeamRole | null;
        const permitted = !capability || hasStudioCapability(
          { isAccountOwner: approvedStudio.isOwner, role },
          capability,
        );
        resolveAccess(permitted ? 'allowed' : 'denied');
      } catch {
        resolveAccess('error');
      }
    };

    void verify();
    return () => { active = false; };
  }, [userId, authLoading, location.pathname]);

  const accessIdentityMatches = Boolean(
    accessIdentity &&
    accessIdentity.userId === (userId ?? null) &&
    accessIdentity.pathname === location.pathname,
  );

  if (authLoading || !accessIdentityMatches || access === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background" role="status" aria-label="Checking creator access">
        <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden="true" />
      </div>
    );
  }

  if (access === 'signin') return <Navigate to="/auth" replace state={{ from: location }} />;
  if (access === 'apply') return <Navigate to="/creator/onboarding" replace state={{ from: location }} />;
  if (access === 'denied') return <Navigate to="/studio" replace state={{ denied: true }} />;
  if (access === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6 text-center" role="alert">
        <p className="max-w-md text-sm text-muted-foreground">
          Creator access could not be verified. Please refresh and try again.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
