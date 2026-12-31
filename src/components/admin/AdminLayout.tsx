import { Component, createContext, useContext, useEffect, useMemo, useState, type ErrorInfo, type ReactNode } from 'react';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { AlertTriangle, Loader2, Menu } from 'lucide-react';

interface AdminHeaderState {
  title?: string;
  description?: string;
  actions?: ReactNode;
}
interface PersistentAdminShellValue {
  setHeader: (header: AdminHeaderState) => void;
}
const PersistentAdminShellContext = createContext<PersistentAdminShellValue | null>(null);

interface AdminRouteErrorBoundaryState {
  hasError: boolean;
}

/**
 * Keeps the shared Admin shell usable when a lazy page or route component fails.
 * The error itself is logged for diagnostics and never rendered to the operator.
 */
export class AdminRouteErrorBoundary extends Component<
  { children: ReactNode },
  AdminRouteErrorBoundaryState
> {
  state: AdminRouteErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AdminRouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Admin route rendering failed', {
      message: error.message,
      componentStack: info.componentStack,
      path: typeof window === 'undefined' ? undefined : window.location.pathname,
    });
  }

  private reloadRoute = () => {
    if (typeof window !== 'undefined') window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          aria-live="assertive"
          className="mx-auto flex min-h-[35vh] max-w-xl flex-col items-center justify-center gap-4 rounded-xl border border-destructive/30 bg-card p-6 text-center"
        >
          <AlertTriangle className="h-8 w-8 text-destructive" aria-hidden="true" />
          <div className="space-y-2">
            <h2 className="text-lg font-semibold">This Admin section could not be loaded</h2>
            <p className="text-sm text-muted-foreground">
              Your access has not changed. Reload this section to try again, or use the Admin navigation to open another area.
            </p>
          </div>
          <Button onClick={this.reloadRoute}>Reload section</Button>
        </section>
      );
    }

    return this.props.children;
  }
}

export function AdminRouteLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading administration section"
      className="grid min-h-[35vh] place-items-center bg-background text-foreground"
    >
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Loading administration section…
      </span>
    </div>
  );
}

export function AdminRouteShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [header, setHeader] = useState<AdminHeaderState>({ title: 'Administration' });
  const contextValue = useMemo(() => ({ setHeader }), []);

  return (
    <PersistentAdminShellContext.Provider value={contextValue}>
      <div className="min-h-screen bg-background">
        <div className="hidden md:block"><AdminSidebar /></div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className="w-64 p-0"><SheetTitle className="sr-only">Admin navigation</SheetTitle><SheetDescription className="sr-only">Navigate between DeGame administration sections.</SheetDescription><AdminSidebar onNavigate={() => setOpen(false)} /></SheetContent>
        </Sheet>
        <div className="md:pl-64">
          <AdminHeader title={header.title} description={header.description} actions={header.actions}>
            <Button variant="ghost" size="icon" aria-label="Open menu" className="md:hidden" onClick={() => setOpen(true)}>
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
          </AdminHeader>
          <main className="p-4 md:p-6"><AdminRouteErrorBoundary>{children}</AdminRouteErrorBoundary></main>
        </div>
      </div>
    </PersistentAdminShellContext.Provider>
  );
}

interface AdminLayoutProps {
  children: ReactNode;
  title?: string;
  description?: string;
  actions?: ReactNode;
}

export function AdminLayout({ children, title, description, actions }: AdminLayoutProps) {
  const persistentShell = useContext(PersistentAdminShellContext);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (persistentShell && (title || description || actions)) {
      persistentShell.setHeader({ title, description, actions });
    }
  }, [persistentShell, title, description, actions]);

  if (persistentShell) return <>{children}</>;

  return (
    <div className="min-h-screen bg-background">
      <div className="hidden md:block"><AdminSidebar /></div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 p-0"><SheetTitle className="sr-only">Admin navigation</SheetTitle><SheetDescription className="sr-only">Navigate between DeGame administration sections.</SheetDescription><AdminSidebar onNavigate={() => setOpen(false)} /></SheetContent>
      </Sheet>
      <div className="md:pl-64">
        <AdminHeader title={title} description={description} actions={actions}>
          <Button variant="ghost" size="icon" aria-label="Open menu" className="md:hidden" onClick={() => setOpen(true)}>
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>
        </AdminHeader>
        <main className="p-4 md:p-6"><AdminRouteErrorBoundary>{children}</AdminRouteErrorBoundary></main>
      </div>
    </div>
  );
}
