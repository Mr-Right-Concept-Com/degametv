import {
  Link as TanStackLink,
  Navigate as TanStackNavigate,
  useLocation as useTanStackLocation,
  useNavigate as useTanStackNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { useCallback, type ComponentProps, type ReactNode } from "react";

type NavigateOptions = { replace?: boolean; state?: unknown };
type NavigateTarget = number | string | { to: string; replace?: boolean; state?: unknown };

export function useNavigate() {
  const navigate = useTanStackNavigate() as unknown as (options: Record<string, unknown>) => Promise<void>;
  return useCallback((target: NavigateTarget, options: NavigateOptions = {}) => {
    if (typeof target === "number") {
      window.history.go(target);
      return;
    }
    const value = typeof target === "string" ? { to: target } : target;
    return navigate({
      to: value.to,
      replace: value.replace ?? options.replace,
      state: value.state ?? options.state,
    });
  }, [navigate]);
}

export function useLocation() {
  const location = useTanStackLocation();
  return {
    ...location,
    pathname: location.pathname,
    search: location.searchStr,
    hash: location.hash,
    state: location.state,
  };
}

export function useParams<T extends Record<string, string | undefined> = Record<string, string | undefined>>() {
  return useRouterState({
    select: (state) => state.matches[state.matches.length - 1]?.params ?? {},
  } as never) as T;
}

export function useSearchParams(): [
  URLSearchP¶»§q«^