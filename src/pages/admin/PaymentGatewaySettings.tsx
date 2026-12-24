import { AdminLayout } from '@/components/admin/AdminLayout';
import { ProviderRegistryPanel } from '@/components/admin/ProviderRegistryPanel';

export default function PaymentGatewaySettings() {
  return <AdminLayout title="Universal Provider Registry" description="Manage every registered provider capability, Vault credentials, test/live modes, routing priority and runtime fallback from one control plane. Provider changes are resolved server-side without rebuilding the frontend.">
    <ProviderRegistryPanel initialCapability="payments" />
  </AdminLayout>;
}
