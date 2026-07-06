export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // ── Sentry ─────────────────────────────────────────────────────────────
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      await import('./sentry.server.config');
    }

    // ── OpenTelemetry ──────────────────────────────────────────────────────
    // Only initialise when an OTLP endpoint is configured to avoid noise in dev
    if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
      const { NodeSDK } = await import('@opentelemetry/sdk-node');
      const { OTLPTraceExporter } = await import(
        '@opentelemetry/exporter-trace-otlp-http'
      );
      const { HttpInstrumentation } = await import(
        '@opentelemetry/instrumentation-http'
      );

      const sdk = new NodeSDK({
        serviceName: process.env.OTEL_SERVICE_NAME ?? 'ai-job-matching-platform',
        traceExporter: new OTLPTraceExporter({
          url:
            process.env.OTEL_EXPORTER_OTLP_ENDPOINT +
            '/v1/traces',
          headers: process.env.OTEL_EXPORTER_OTLP_HEADERS
            ? JSON.parse(process.env.OTEL_EXPORTER_OTLP_HEADERS)
            : {},
        }),
        instrumentations: [new HttpInstrumentation()],
      });

      sdk.start();

      // Graceful shutdown
      process.on('SIGTERM', () => {
        sdk.shutdown().catch(console.error);
      });
    }
  }
}
