'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { initPostHog, identifyUser, resetUser, trackPageView } from '@/lib/analytics/posthog.client';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Initialises PostHog once, tracks route changes, and identifies the
 * authenticated user whenever auth state changes.
 * No-op when NEXT_PUBLIC_POSTHOG_KEY is not set.
 */
export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();

  // Initialise PostHog exactly once on mount
  useEffect(() => {
    initPostHog();
  }, []);

  // Identify / reset user whenever auth state changes
  useEffect(() => {
    if (user) {
      identifyUser(user.id, {
        email: user.email,
        name: user.name,
        role: user.role,
      });
    } else {
      resetUser();
    }
  }, [user]);

  // Track page views on navigation
  useEffect(() => {
    if (pathname) trackPageView(pathname);
  }, [pathname]);

  return <>{children}</>;
}
