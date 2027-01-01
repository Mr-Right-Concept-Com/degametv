import { AdminModuleUnavailable } from '@/components/admin/AdminModuleUnavailable';

export default function DeveloperPlatform() {
  return (
    <AdminModuleUnavailable
      title="Developer Platform"
      summary="The developer platform is not released. API applications, credential issuance, webhook delivery, usage metering, and developer billing do not yet have a verified production data and action contract. No sample API keys or simulated webhook statuses are shown."
      requiredCapabilities={[
        'A persisted application registry with owner and tenant isolation.',
        'Server-only API credential issuance, scoped permissions, rotation, and revocation.',
        'Signed webhook delivery, retries, replay protection, and delivery logs.',
        'Usage metering, quotas, billing, and audited administrator controls.',
        'Authenticated end-to-end tests for positive and denied access paths.',
      ]}
    />
  );
}
