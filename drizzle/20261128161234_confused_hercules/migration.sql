CREATE TABLE "workflow" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"description" text,
	"nodes" jsonb DEFAULT '[]' NOT NULL,
	"edges" jsonb DEFAULT '[]' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "workflow_created_by_idx" ON "workflow" ("created_by");--> statement-breakpoint
CREATE INDEX "workflow_created_at_idx" ON "workflow" ("created_at");--> statement-breakpoint
ALTER TABLE "workflow" ADD CONSTRAINT "workflow_created_by_user_id_fkey" FOREIGN KEY ("created_by") REFERENCES "user"("id");