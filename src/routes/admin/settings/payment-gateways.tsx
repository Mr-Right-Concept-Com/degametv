import { createFileRoute, Navigate } from '@tanstack/react-router';

export const Route = createFileRoute('/admin/settings/payment-gateways')({
  component: () => <Navigate to="/admin/providers" replace />,
});
