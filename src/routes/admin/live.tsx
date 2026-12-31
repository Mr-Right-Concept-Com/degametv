import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from '@/components/auth/ProtectedAdminRoute';
import { FeatureGate } from '@/components/auth/FeatureGate';

const Page = lazy(() => import('@/pages/admin/live/StreamManagement'));

export const Route = createFileRoute('/admin/live')({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.live"><Page /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
