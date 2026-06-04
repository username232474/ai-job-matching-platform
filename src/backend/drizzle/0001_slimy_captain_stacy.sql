ALTER TABLE "job_seeker_profiles" ADD COLUMN "has_no_experience" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "category" varchar(100);