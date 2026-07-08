-- Create api_request_logs table for tracking API performance metrics
-- Used to compute real latency percentiles, request rates, and error rates
CREATE TABLE IF NOT EXISTS "api_request_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"method" varchar(10) NOT NULL,
	"path" text NOT NULL,
	"status_code" integer NOT NULL,
	"duration_ms" integer NOT NULL,
	"user_id" text,
	"ip_address" varchar(45),
	"timestamp" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- Index on timestamp DESC for time-range queries (recent requests, p50/p95/p99)
CREATE INDEX IF NOT EXISTS "idx_api_request_logs_timestamp" ON "api_request_logs"("timestamp" DESC);
--> statement-breakpoint
-- Index on path for per-endpoint metrics
CREATE INDEX IF NOT EXISTS "idx_api_request_logs_path" ON "api_request_logs"("path");
--> statement-breakpoint
-- Index on status_code for error rate queries
CREATE INDEX IF NOT EXISTS "idx_api_request_logs_status" ON "api_request_logs"("status_code");
