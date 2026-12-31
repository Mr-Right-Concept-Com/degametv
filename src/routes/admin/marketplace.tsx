import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from '@/components/auth/ProtectedAdminRoute';
import { FeatureGate } from '@/components/auth/FeatureGate';

const Page = lazy(() => import('@/pages/admin/marketplace/MarketplaceManagement'));

export const Route = createFileRoute('/admin/marketplace')({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.marketplace"><Page /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
