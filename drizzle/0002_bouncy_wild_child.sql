CREATE TABLE "talent_pool" (
	"id" serial PRIMARY KEY NOT NULL,
	"employer_id" integer,
	"candidate_id" integer,
	"notes" text,
	"status" varchar(50) DEFAULT 'saved',
	"match_score" numeric(5, 2),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "talent_pool" ADD CONSTRAINT "talent_pool_employer_id_users_id_fk" FOREIGN KEY ("employer_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talent_pool" ADD CONSTRAINT "talent_pool_candidate_id_users_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;