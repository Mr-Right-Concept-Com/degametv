import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/useAuth";
import { RuntimeConfigProvider } from "@/contexts/RuntimeConfigContext";
import { BrandingProvider } from "@/components/branding/BrandingProvider";
import { TenantProvider } from "@/hooks/useTenant";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RuntimeConfigProvider>
          <BrandingProvider>
            <TenantProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                {children}
              </TooltipProvider>
            </TenantProvider>
          </BrandingProvider>
        </RuntimeConfigProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
