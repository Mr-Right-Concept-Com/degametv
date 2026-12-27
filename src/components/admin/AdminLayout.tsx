import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Menu } from 'lucide-react';

interface AdminHeaderState {
  title?: string;
  description?: string;
  actions?: ReactNode;
}
interface PersistentAdminShellValue {
  setHeader: (header: AdminHeaderState) => void;
}
const PersistentAdminShellContext = createContext<PersistentAdminShellValue | null>(null);

export function AdminRouteShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [header, setHeader] = useState<AdminHeaderState>({ title: 'Administration' });

  return (
    <PersistentAdminShellContext.Provider value={{ setHeader }}>
      <div className="min-h-screen bg-background">
        <div className="hidden md:block"><AdminSidebar /></div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className="w-64 p-0"><AdminSidebar onNavigate={() => setOpen(false)} /></SheetContent>
        </Sheet>
        <div className="md:pl-64">
          <AdminHeader title={header.title} description={header.description} actions={header.actions}>
            <Button variant="ghost" size="icon" aria-label="Open menu" className="md:hidden" onClick={() => setOpen(true)}>
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
          </AdminHeader>
          <main className="p-4 md:p-6">{children}</main>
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

  useEffect(() => {
    if (persistentShell && (title || description || actions)) {
      persistentShell.setHeader({ title, description, actions });
    }
  }, [persistentShell, title, description, actions]);

  if (persistentShell) return <>{children}</>;

  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      <div className="hidden md:block"><AdminSidebar /></div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 p-0"><AdminSidebar onNavigate={() => setOpen(false)} /></SheetContent>
      </Sheet>
      <div className="md:pl-64">
        <AdminHeader title={title} description={description} actions={actions}>
          <Button variant="ghost" size="icon" aria-label="Open menu" className="md:hidden" onClick={() => setOpen(true)}>
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>
        </AdminHeader>
        <main className="p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
