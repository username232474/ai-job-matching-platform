'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { initPostHog, trackPageView } from '@/lib/analytics/posthog.client';

/**
 * Initialises PostHog once and tracks route changes.
 * Wrap inside the root layout alongside other providers.
 * No-op when NEXT_PUBLIC_POSTHOG_KEY is not set.
 */
export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    initPostHog();
  }, []);

  useEffect(() => {
    if (pathname) trackPageView(pathname);
  }, [pathname]);

  return <>{children}</>;
}
