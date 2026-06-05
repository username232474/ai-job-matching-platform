export async function register() {
  // Sentry is disabled until NEXT_PUBLIC_SENTRY_DSN is configured
  // To enable: npm install @sentry/nextjs and set NEXT_PUBLIC_SENTRY_DSN in .env.local
  if (process.env.NEXT_PUBLIC_SENTRY_DSN && process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
  }
}