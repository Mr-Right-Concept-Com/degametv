import { ReactNode } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { AIConcierge } from '@/components/ai/AIConcierge';
import { MobileViewerNav } from './MobileViewerNav';

interface MainLayoutProps {
  children: ReactNode;
  showFooter?: boolean;
}

export function MainLayout({ children, showFooter = true }: MainLayoutProps) {
  return (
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
  );
}
