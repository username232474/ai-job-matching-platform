/**
 * PostHog analytics client — graceful no-op stub.
 *
 * posthog-js is not yet installed (no network in dev environment).
 * All functions are safe no-ops until the package is available.
 *
 * To enable PostHog:
 *   1. Run: npm install posthog-js
 *   2. Add NEXT_PUBLIC_POSTHOG_KEY to .env.local
 *   3. Replace this file with the full implementation
 */

export async function initPostHog(): Promise<void> {
  // No-op until posthog-js is installed
}

export function trackEvent(_event: string, _properties?: Record<string, unknown>): void {
  // No-op
}

export function identifyUser(_userId: string, _traits?: Record<string, unknown>): void {
  // No-op
}

export function resetUser(): void {
  // No-op
}

export function trackPageView(_path: string): void {
  // No-op
}
