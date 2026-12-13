ALTER TYPE "public"."match_stage" ADD VALUE 'quartas' BEFORE 'semifinal';--> statement-breakpoint
ALTER TABLE "draws" ADD COLUMN "group_count" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "group_name" varchar(1);--> statement-breakpoint
ALTER TABLE "teams" ADD COLUMN "group_name" varchar(1);