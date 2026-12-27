import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/useAuth";
import { RuntimeConfigProvider } from "@/contexts/RuntimeConfigContext";
import { BrandingProvider } from "@/components/branding/BrandingProvider";
import { TenantProvider, useTenant } from "@/hooks/useTenant";
import { useAuth } from "@/hooks/useAuth";
import { startRealtimeUpdateService } from "@/services/realtimeUpdateService";
import { PwaUpdateManager } from "@/components/routing/PwaUpdateManager";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";

function RealtimeAndUpdates({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const tenant = useTenant() as { role?: string; isAdmin?: boolean };
  const queryClient = useQueryClient();
  useEffect(() => startRealtimeUpdateService(queryClient, user?.id ?? null, Boolean(tenant.isAdmin || tenant.role === "admin" || tenant.role === "super_admin")), [queryClient, user?.id, tenant.isAdmin, tenant.role]);
  return <>{children}<PwaUpdateManager /></>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.degameHydrated = "true";
  }, []);

  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
        retry: 1,
      },
      mutations: {
        retry: false,
      },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RuntimeConfigProvider>
          <BrandingProvider>
            <TenantProvider>
              <RealtimeAndUpdates>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                {children}
              </TooltipProvider>
              </RealtimeAndUpdates>
            </TenantProvider>
          </BrandingProvider>
        </RuntimeConfigProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
