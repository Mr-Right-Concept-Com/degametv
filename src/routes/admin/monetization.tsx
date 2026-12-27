import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { ProtectedAdminRoute } from '@/components/auth/ProtectedAdminRoute';
import { FeatureGate } from '@/components/auth/FeatureGate';

const Page = lazy(() => import('@/pages/admin/monetization/BillingManagement'));

export const Route = createFileRoute('/admin/monetization')({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading administration module…</span></div>}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.finance"><Page /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
