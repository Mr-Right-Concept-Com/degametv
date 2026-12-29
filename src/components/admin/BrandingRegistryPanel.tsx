import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/routing/router-compat";
import { Palette, ArrowUpRight } from "lucide-react";

/**
 * Compatibility entry point for older Admin dashboards.
 * All branding writes now go through the canonical, capability-gated Brand Profiles page.
 */
export function BrandingRegistryPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><Palette className="h-4 w-4" />DeGame Brand System</CardTitle>
        <CardDescription>Manage the platform identity, supplied logo assets, colours, typography and public brand profiles from one versioned, audited control surface.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild><Link to="/admin/settings/brand-profiles">Open Brand Profiles <ArrowUpRight className="ml-2 h-4 w-4" /></Link></Button>
      </CardContent>
    </Card>
  );
}
