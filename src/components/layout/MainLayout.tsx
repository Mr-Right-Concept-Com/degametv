import { createContext, ReactNode, useContext } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { AIConcierge } from '@/components/ai/AIConcierge';
import { MobileViewerNav } from './MobileViewerNav';

export const PersistentMainShellContext = createContext(false);

interface MainLayoutProps {
  children: ReactNode;
  showFooter?: boolean;
  persistent?: boolean;
}

export function MainLayout({ children, showFooter = true, persistent = false }: MainLayoutProps) {
  const insidePersistentShell = useContext(PersistentMainShellContext);
  if (insidePersistentShell && !persistent) return <>{children}</>;
  return (
    <PersistentMainShellContext.Provider value={true}>
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 pt-16">
        {children}
      </main>
      {showFooter && <Footer />}
      <AIConcierge />
      <MobileViewerNav />
      <div className="h-16 shrink-0 md:hidden" aria-hidden="true" />
    </div>
    </PersistentMainShellContext.Provider>
  );
}
