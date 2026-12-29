import { createContext, ReactNode, useContext, useState } from "react";
import { StudioSidebar } from "./StudioSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useBranding } from "@/components/branding/BrandingProvider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Menu } from "lucide-react";

export const PersistentStudioShellContext = createContext(false);

interface StudioLayoutProps {
  children: ReactNode;
  title?: string;
  description?: string;
  actions?: ReactNode;
  persistent?: boolean;
}

export function StudioLayout({ children, title, description, actions, persistent = false }: StudioLayoutProps) {
  const insidePersistentShell = useContext(PersistentStudioShellContext);
  const { user } = useAuth();
  const branding = useBranding();
  const [open, setOpen] = useState(false);
  if (insidePersistentShell && !persistent) return <>{children}</>;

  return (
    <PersistentStudioShellContext.Provider value={true}>
      <div className="min-h-dvh bg-background safe-top">
        <div className="hidden md:block"><StudioSidebar /></div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className="h-dvh w-64 overflow-hidden p-0">
            <StudioSidebar onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <div className="min-h-dvh min-w-0 md:pl-64">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/90 px-3 backdrop-blur-xl md:h-16 md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Button variant="ghost" size="icon" aria-label="Open menu" className="shrink-0 md:hidden" onClick={() => setOpen(true)}>
                <Menu className="h-5 w-5" aria-hidden="true" />
              </Button>
              <img src={branding.markUrl} alt={branding.platformName + " mark"} className="h-7 w-7 shrink-0 object-contain" />
              <div className="min-w-0">
                {title && <h1 className="truncate text-base font-bold text-foreground md:text-lg">{title}</h1>}
                {description && <p className="hidden truncate text-xs text-muted-foreground sm:block">{description}</p>}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {actions}
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                <span className="text-xs font-bold text-primary">{user?.email?.charAt(0).toUpperCase() ?? "D"}</span>
              </div>
            </div>
          </header>
          <main className="min-w-0 p-3 sm:p-4 md:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </PersistentStudioShellContext.Provider>
  );
}
