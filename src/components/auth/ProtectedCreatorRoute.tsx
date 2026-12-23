import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from "@/lib/routing/router-compat";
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
  { matches: path => path === '/studio/create' || path === '/studio/movies' || path === '/studi¶»§q«^