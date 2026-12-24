import { createContext, ReactNode, useContext } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { AIConcierge } from '@/components/ai/AIConcierge';
import { MobileViewerNav } from './MobileViewerNav';
import { useAuth } from '@/hooks/useAuth';

function AuthenticatedAIConcierge() {
  const { user, loading } = useAuth();
  if (loading || !user) return null;
  return <AIConcierge />;
}

export const PersistentMainShellContext = createContext(false);

interface MainLayoutProps {
  children: ReactNode;
  showFooter?: boolean;
  persistent?: boolean;
  chromeVisible?: boolean;
}

export function MainLayout({ children, showFooter = true, persistent = false, chromeVisible = true }: MainLayoutProps) {
  const insidePersistentShell = useContext(PersistentMainShellContext);
  if (insidePersistentShell && !persistent) return <>{children}</>;
  return (
    <PersistentMainShellContext.Provider value={true}>
    <div className="min-h-screen flex flex-col bg-background">
      <div data-testid="primary-navigation-shell" className={chromeVisible ? "contents" : "hidden"} aria-hidden={!chromeVisible}>
        <Navbar />
      </div>
      <main className={chromeVisible ? "flex-1 pt-16" : "flex-1"}>
        {children}
      </main>
      <div className={chromeVisible && showFooter ? "contents" : "hidden"} aria-hidden={!chromeVisible || !showFooter}>
        <Footer />
      </div>
      <div className={chromeVisible ? "contents" : "hidden"} aria-hidden={!chromeVisible}>
        <AuthenticatedAIConcierge />
        <MobileViewerNav />
        <div className="h-16 shrink-0 md:hidden" aria-hidden="true" />
      </div>
    </div>
    </PersistentMainShellContext.Provider>
  );
}
