import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from "@/lib/routing/router-compat";
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { invokeFn } from '@/lib/invokeFn';
import { hasStudioCapability, type StudioCapability, type StudioTeamRole } from '../../../supabase/functions/_shared/creator-team-permissions';
import { Loader2 } from 'lucide-react';

type CreatorAccess = 'allowed' | 'apply' | 'signin' | 'error';
type AccessSnapshot = {
  state: CreatorAccess;
  isOwner: boolean;
  role: StudioTeamRole | null;
};
type CachedAccess = { expiresAt: number; value: AccessSnapshot };

const ACCESS_CACHE_TTL_MS = 60_000;
const accessCache = new Map<string, CachedAccess>();
const pendingAccess = new Map<string, Promise<AccessSnapshot>>();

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

function readCachedAccess(userId: string): AccessSnapshot | null {
  const cached = accessCache.get(userId);
  if (!cached) return null;
  if (cached.expiresAt <= Date.now()) {
    accessCache.delete(userId);
    return null;
  }
  return cached.value;
}

async function resolveCreatorAccess(userId: string): Promise<AccessSnapshot> {
  const cached = readCachedAccess(userId);
  if (cached) return cached;

  const pending = pendingAccess.get(userId);
  if (pending) return pending;

  const request = (async (): Promise<AccessSnapshot> => {
    const { data: roles, error: roleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .in('role', ['creator', 'super_admin', 'platform_admin']);

    if (roleError) throw roleError;
    const roleSet = new Set((roles ?? []).map(row => row.role));
    if (roleSet.has('super_admin') || roleSet.has('platform_admin')) {
      return { state: 'allowed', isOwner: true, role: null };
    }

    const membershipAccess = await invokeFn<{
      studios: Array<{ id: string; status: string; role: string | null; isOwner: boolean }>;
    }>('creator-onboarding', { action: 'list_my_studios' });

    if (!membershipAccess.ok) {
      throw new Error(membershipAccess.error ?? 'Studio access could not be verified.');
    }

    const approvedStudio = (membershipAccess.data?.studios ?? []).find(studio => studio.status === 'approved');
    if (!approvedStudio) return { state: 'apply', isOwner: false, role: null };

    return {
      state: 'allowed',
      isOwner: approvedStudio.isOwner,
      role: (approvedStudio.isOwner ? 'OWNER' : approvedStudio.role) as StudioTeamRole | null,
    };
  })();

  pendingAccess.set(userId, request);
  try {
    const value = await request;
    accessCache.set(userId, { value, expiresAt: Date.now() + ACCESS_CACHE_TTL_MS });
    return value;
  } finally {
    pendingAccess.delete(userId);
  }
}

export function ProtectedCreatorRoute({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;
  const location = useLocation();
  const [resolved, setResolved] = useState<{ userId: string; value: AccessSnapshot } | null>(() => {
    if (!userId) return null;
    const value = readCachedAccess(userId);
    return value ? { userId, value } : null;
  });

  useEffect(() => {
    let active = true;
    if (authLoading) return () => { active = false; };
    if (!userId) {
      setResolved(null);
      return () => { active = false; };
    }

    const cached = readCachedAccess(userId);
    if (cached) {
      setResolved({ userId, value: cached });
      return () => { active = false; };
    }

    setResolved(null);
    void resolveCreatorAccess(userId)
      .then(value => {
        if (active) setResolved({ userId, value });
      })
      .catch(() => {
        if (active) setResolved({ userId, value: { state: 'error', isOwner: false, role: null } });
      });

    return () => { active = false; };
  }, [userId, authLoading]);

  const access = resolved && resolved.userId === userId ? resolved.value : userId ? readCachedAccess(userId) : null;

  if (authLoading || (userId && !access)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background" role="status" aria-label="Checking creator access">
        <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden="true" />
      </div>
    );
  }

  if (!userId || access?.state === 'signin') {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }
  if (access?.state === 'apply') {
    return <Navigate to="/creator/onboarding" replace state={{ from: location }} />;
  }
  if (access?.state === 'error' || !access) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6 text-center" role="alert">
        <p className="max-w-md text-sm text-muted-foreground">
          Creator access could not be verified. Please refresh and try again.
        </p>
      </div>
    );
  }

  const capability = requiredCapability(location.pathname);
  const permitted = !capability || hasStudioCapability(
    { isAccountOwner: access.isOwner, role: access.role },
    capability,
  );
  if (!permitted) return <Navigate to="/studio" replace state={{ denied: true }} />;

  return <>{children}</>;
}
