import {
  pgEnum,
  pgTable,
  text,
  timestamp,
  index,
  integer,
} from "drizzle-orm/pg-core";
import { user } from "./user";
import { boardColumn } from "./board-column";

export const taskStatusEnum = pgEnum("task_status", [
  "pending",
  "in_progress",
  "completed",
]);

export const task = pgTable(
  "task",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    status: taskStatusEnum("status")
      .notNull()
      .default("pending"),
    description: text("description"),
    priority: text("priority").notNull().default("medium"),
    columnId: text("column_id").references(() => boardColumn.id, { onDelete: "set null" }),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull(),
    assignedTo: text("assigned_to").references(() => user.id),
  },
  (table) => [
    index("task_status_idx").on(table.status),
    index("task_created_at_idx").on(table.createdAt),
    index("task_assigned_to_idx").on(table.assignedTo),
    index("task_column_idx").on(table.columnId),
  ],
);