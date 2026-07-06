/**
 * PostHog analytics client.
 * Only initialises when NEXT_PUBLIC_POSTHOG_KEY is set and posthog-js is installed.
 * All calls are silent no-ops otherwise.
 *
 * Install: npm install posthog-js
 * Configure: add NEXT_PUBLIC_POSTHOG_KEY to .env.local
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let posthog: any = null;

export async function initPostHog(): Promise<void> {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://app.posthog.com';

  if (!key || typeof window === 'undefined') return;

  try {
    // @ts-ignore — posthog-js may not be installed yet
    const ph = await import('posthog-js').then(m => m.default).catch(() => null);
    if (!ph) return;

    ph.init(key, {
      api_host: host,
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: false,
      persistence: 'localStorage',
      loaded: (client: typeof ph) => {
        posthog = client;
      },
    });
  } catch {
    // posthog-js not installed — silent no-op
  }
}

export function trackEvent(event: string, properties?: Record<string, unknown>): void {
  posthog?.capture(event, properties);
}

export function identifyUser(userId: string, traits?: Record<string, unknown>): void {
  posthog?.identify(userId, traits);
}

export function resetUser(): void {
  posthog?.reset();
}

export function trackPageView(path: string): void {
  posthog?.capture('$pageview', { $current_url: path });
}
