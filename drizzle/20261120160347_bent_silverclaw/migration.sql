CREATE TABLE "board_column" (
	"id" text PRIMARY KEY,
	"board_id" text NOT NULL,
	"title" text NOT NULL,
	"color" text DEFAULT '#64748b' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "board" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "priority" text DEFAULT 'medium' NOT NULL;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "column_id" text;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "task_column_idx" ON "task" ("column_id");--> statement-breakpoint
CREATE INDEX "board_column_board_idx" ON "board_column" ("board_id");--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_column_id_board_column_id_fkey" FOREIGN KEY ("column_id") REFERENCES "board_column"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "board_column" ADD CONSTRAINT "board_column_board_id_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "board"("id") ON DELETE CASCADE;