/**
 * PostHog analytics client — safe dynamic import so missing package never crashes the app.
 * Falls back to no-ops when posthog-js is not installed or NEXT_PUBLIC_POSTHOG_KEY is unset.
 */

let _ph: any = null;
let _initialized = false;

async function getPostHog() {
  if (typeof window === 'undefined') return null;
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return null;
  if (_ph) return _ph;
  try {
    const mod = await import('posthog-js');
    _ph = mod.default ?? mod;
    return _ph;
  } catch {
    return null;
  }
}

export function initPostHog(): void {
  if (typeof window === 'undefined' || !process.env.NEXT_PUBLIC_POSTHOG_KEY || _initialized) return;
  _initialized = true;
  getPostHog().then((ph) => {
    if (!ph) return;
    try {
      ph.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://app.posthog.com',
        loaded: (instance: any) => {
          if (process.env.NODE_ENV === 'development') instance.opt_out_capturing();
        },
      });
    } catch {}
  });
}

export function identifyUser(userId: string, traits?: Record<string, unknown>): void {
  getPostHog().then((ph) => { try { ph?.identify(userId, traits); } catch {} });
}

export function trackEvent(event: string, properties?: Record<string, unknown>): void {
  getPostHog().then((ph) => { try { ph?.capture(event, properties); } catch {} });
}

export function resetUser(): void {
  getPostHog().then((ph) => { try { ph?.reset(); } catch {} });
}

export function trackPageView(path: string): void {
  getPostHog().then((ph) => { try { ph?.capture('$pageview', { $current_url: path }); } catch {} });
}
