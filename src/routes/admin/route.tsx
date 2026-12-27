import { Outlet, createFileRoute } from '@tanstack/react-router';
import { AdminRouteShell } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from '@/components/auth/ProtectedAdminRoute';

export const Route = createFileRoute('/admin')({
  component: () => (
    <ProtectedAdminRoute>
      <AdminRouteShell><Outlet /></AdminRouteShell>
    </ProtectedAdminRoute>
  ),
});
