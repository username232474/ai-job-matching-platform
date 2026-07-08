/**
 * PostHog analytics client — real implementation.
 *
 * All calls are guarded by:
 *   1. typeof window !== 'undefined' (SSR safety)
 *   2. NEXT_PUBLIC_POSTHOG_KEY presence (graceful no-op when not configured)
 *   3. try/catch wrappers (never block user actions on analytics errors)
 */

import posthog from 'posthog-js';

let _initialized = false;

export function initPostHog(): void {
  if (
    typeof window === 'undefined' ||
    !process.env.NEXT_PUBLIC_POSTHOG_KEY ||
    _initialized
  ) {
    return;
  }

  try {
    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://app.posthog.com',
      loaded: (ph) => {
        if (process.env.NODE_ENV === 'development') ph.opt_out_capturing();
      },
    });
    _initialized = true;
  } catch {
    // Never throw — analytics must not break the app
  }
}

export function identifyUser(userId: string, traits?: Record<string, unknown>): void {
  if (typeof window === 'undefined' || !process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  try {
    posthog.identify(userId, traits);
  } catch {}
}

export function trackEvent(event: string, properties?: Record<string, unknown>): void {
  if (typeof window === 'undefined' || !process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  try {
    posthog.capture(event, properties);
  } catch {}
}

export function resetUser(): void {
  if (typeof window === 'undefined' || !process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  try {
    posthog.reset();
  } catch {}
}

export function trackPageView(path: string): void {
  if (typeof window === 'undefined' || !process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  try {
    posthog.capture('$pageview', { $current_url: path });
  } catch {}
}
