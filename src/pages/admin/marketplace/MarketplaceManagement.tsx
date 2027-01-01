import { AdminModuleUnavailable } from '@/components/admin/AdminModuleUnavailable';

export default function MarketplaceManagement() {
  return (
    <AdminModuleUnavailable
      title="Marketplace Management"
      summary="The marketplace admin domain is not released. No production marketplace listing, transaction, or settlement data source is registered, so this screen intentionally exposes no simulated inventory or revenue."
      requiredCapabilities={[
        'A production listing and ownership contract with row-level and tenant isolation.',
        'Audited listing review, takedown, restoration, and dispute actions.',
        'Verified checkout, settlement, refund, and reconciliation workflows.',
        'Provider-backed end-to-end tests and operational audit evidence.',
      ]}
    />
  );
}
