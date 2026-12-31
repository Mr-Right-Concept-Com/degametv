import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from '@/components/auth/ProtectedAdminRoute';
import { FeatureGate } from '@/components/auth/FeatureGate';

const Page = lazy(() => import('@/pages/admin/xr/XRManagement'));

export const Route = createFileRoute('/admin/xr')({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.xr"><Page /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
