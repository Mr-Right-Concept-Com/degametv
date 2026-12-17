import { useEffect } from "react";
import {
  Link as TanStackLink,
  useLocation as useTanStackLocation,
  useNavigate as useTanStackNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";

type NavigateOptions = { replace?: boolean; state?: unknown };
type NavigateTarget = number | string | { to: string; replace?: boolean; state?: unknown };

export function useNavigate() {
  const navigate = useTanStackNavigate() as unknown as (options: Record<string, unknown>) => Promise<void>;
  return (target: NavigateTarget, options: NavigateOptions = {}) => {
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
  };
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
  URLSearchParams,
  (next: URLSearchParams | ((current: URLSearchParams) => URLSearchParams), options?: NavigateOptions) => void,
] {
  const location = useTanStackLocation();
  const router = useRouter();
  const params = new URLSearchParams(location.searchStr);
  const setParams = (
    next: URLSearchParams | ((current: URLSearchParams) => URLSearchParams),
    options: NavigateOptions = {},
  ) => {
    const updated = typeof next === "function" ? next(new URLSearchParams(location.searchStr)) : next;
    const search = Object.fromEntries(updated.entries());
    void router.navigate({
      to: location.pathname as never,
      search: search as never,
      replace: options.replace,
      state: options.state as never,
    });
  };
  return [params, setParams];
}

type LinkProps = Omit<ComponentProps<typeof TanStackLink>, "to"> & { to: string };

export function Link({ to, ...props }: LinkProps) {
  return <TanStackLink to={to as never} {...props} />;
}

export type NavLinkProps = Omit<LinkProps, "className"> & {
  activeClassName?: string;
  pendingClassName?: string;
  className?: string | ((state: { isActive: boolean; isPending: boolean }) => string);
};

export function NavLink({ to, className, activeClassName = "", pendingClassName = "", ...props }: NavLinkProps) {
  const pathname = useTanStackLocation({ select: (location) => location.pathname });
  const isActive = pathname === to || (to !== "/" && pathname.startsWith(to));
  const resolvedClassName = typeof className === "function"
    ? className({ isActive, isPending: false })
    : [className, isActive ? activeClassName : "", pendingClassName].filter(Boolean).join(" ");
  return <TanStackLink to={to as never} className={resolvedClassName} {...props} />;
}

export function Navigate({ to, replace = false, state }: { to: string; replace?: boolean; state?: unknown }) {
  const navigate = useTanStackNavigate() as unknown as (options: Record<string, unknown>) => Promise<void>;
  useEffect(() => {
    void navigate({ to, replace, state });
  }, [navigate, replace, state, to]);
  return null;
}

export type { ReactNode };
