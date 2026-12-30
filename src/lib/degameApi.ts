import { supabase } from '@/integrations/supabase/client';

/** Resolve the DeGame Worker origin exclusively from runtime deployment config. */
export function getDeGameApiBaseUrl(): string {
  const configured = import.meta.env.VITE_DEGAME_API_URL?.trim();
  if (!configured) throw new Error('DEGAME_API_URL_NOT_CONFIGURED');

  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    throw new Error('DEGAME_API_URL_INVALID');
  }

  if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
    throw new Error('DEGAME_API_URL_MUST_USE_HTTPS');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('DEGAME_API_URL_INVALID');
  }

  return url.toString().replace(/\/$/, '');
}

/** Make an authenticated request to DeGame API without any origin fallback. */
export async function fetchDeGameApi(path: string, init: RequestInit = {}): Promise<Response> {
  if (!path.startsWith('/') || path.startsWith('//')) {
    throw new Error('DEGAME_API_PATH_MUST_BE_ABSOLUTE_PATH');
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const accessToken = data.session?.access_token;
  if (!accessToken) throw new Error('AUTHENTICATION_REQUIRED');

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(`${getDeGameApiBaseUrl()}${path}`, { ...init, headers });
}
