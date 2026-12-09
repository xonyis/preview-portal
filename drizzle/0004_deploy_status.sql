CREATE TYPE "public"."deploy_status" AS ENUM('deploying', 'online', 'failed');--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "deploy_status" "deploy_status" DEFAULT 'deploying' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "github_owner" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "github_repo" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "github_branch" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "deploy_error" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "last_synced_at" timestamp with time zone;--> statement-breakpoint
UPDATE "projects" SET "deploy_status" = 'online' WHERE "upstream_url" IS NOT NULL;