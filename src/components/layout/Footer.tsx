import { Link } from "@/lib/routing/router-compat";
import { useBranding } from '@/components/branding/BrandingProvider';

export function Footer() {
  const branding = useBranding();

  return (
    <footer className="bg-card/50 border-t border-border/50 mt-auto">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              {branding.logoUrl ? (
                <img
                  src={branding.logoUrl}
                  alt={branding.platformName}
                  className="h-auto w-[180px] max-w-full object-contain"
                />
              ) : (
                <span className="font-semibold tracking-tight">{branding.platformName || 'Platform'}</span>
              )}
            </Link>
            <p className="text-muted-foreground text-sm mb-4 max-w-sm">
              {branding.tagline || "Entertainment Without Boundaries."} Create, share, discover, experience and earn across one connected entertainment platform.
            </p>
          </div>

          <div>
            <h2 className="font-semibold mb-4 text-accent">Browse</h2>
            <ul className="space-y-2">
              <li><Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Home</Link></li>
              <li><Link to="/cinema" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Cinema &amp; Premieres</Link></li>
              <li><Link to="/producers" className="text-sm text-muted-foreground hover:text-foreground transition-colors">For Creators</Link></li>
              <li><Link to="/demos" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Product demos</Link></li>
              <li><Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition-colors">My Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4 text-accent">Support</h3>
            <ul className="space-y-2">
              <li><Link to="/faq" className="text-sm text-muted-foreground hover:text-foreground transition-colors">FAQs</Link></li>
              <li><Link to="/contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4 text-accent">Legal</h3>
            <ul className="space-y-2">
              <li><Link to="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Terms of Service</Link></li>
              <li><Link to="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Privacy Policy</Link></li>
              <li><Link to="/refund-policy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Refund Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border/50 text-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} {branding.platformName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
