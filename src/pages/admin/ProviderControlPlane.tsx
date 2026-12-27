import { Link } from '@/lib/routing/router-compat';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { ProviderRegistryPanel } from '@/components/admin/ProviderRegistryPanel';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mail, ShieldCheck } from 'lucide-react';

export default function ProviderControlPlane() {
  return (
    <AdminLayout title="Provider Control Plane" description="Manage registered provider capabilities, payment routing and email delivery from one governed control surface.">
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Mail className="h-5 w-5" /> Email operations</CardTitle>
            <CardDescription>Manage DeGame-owned templates, event assignments and delivery monitoring.</CardDescription>
          </CardHeader>
          <CardContent><Button asChild variant="outline"><Link to="/admin/settings/email">Open email management</Link></Button></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5" /> Privileged governance</CardTitle>
            <CardDescription>Godmode operations remain separately permission-gated and audited.</CardDescription>
          </CardHeader>
          <CardContent><Button asChild variant="outline"><Link to="/admin/godmode">Open privileged Godmode</Link></Button></CardContent>
        </Card>
      </div>
      <Tabs defaultValue="payments" className="space-y-4">
        <TabsList><TabsTrigger value="payments">Payment providers</TabsTrigger><TabsTrigger value="email">Email providers</TabsTrigger><TabsTrigger value="all">All capabilities</TabsTrigger></TabsList>
        <TabsContent value="payments"><ProviderRegistryPanel initialCapability="payments" /></TabsContent>
        <TabsContent value="email"><ProviderRegistryPanel initialCapability="email" /></TabsContent>
        <TabsContent value="all"><ProviderRegistryPanel /></TabsContent>
      </Tabs>
    </AdminLayout>
  );
}
