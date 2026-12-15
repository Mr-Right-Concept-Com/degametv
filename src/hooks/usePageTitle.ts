import { useEffect } from 'react';
import { useBranding } from '@/components/branding/BrandingProvider';

export function usePageTitle(title: string) {
  const { platformName } = useBranding();

  useEffect(() => {
    const previousTitle = document.title;
    const brandName = platformName.trim() || 'Platform';
    document.title = title ? `${title} — ${brandName}` : brandName;
    return () => { document.title = previousTitle; };
  }, [title, platformName]);
}
