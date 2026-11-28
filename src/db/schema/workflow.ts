import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./user";

export type WorkflowNodeRecord = {
  id: string;
  type: "employee" | "manager" | "admin";
  position: { x: number; y: number };
  data: {
    label: string;
    description: string;
  };
};

export type WorkflowEdgeRecord = {
  id: string;
  type: "approval";
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  data: {
    label: string;
    status: "approved" | "rejected";
  };
};

export const workflow = pgTable(
  "workflow",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    nodes: jsonb("nodes")
      .$type<WorkflowNodeRecord[]>()
      .notNull()
      .default([]),
    edges: jsonb("edges")
      .$type<WorkflowEdgeRecord[]>()
      .notNull()
      .default([]),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("workflow_created_by_idx").on(table.createdBy),
    index("workflow_created_at_idx").on(table.createdAt),
  ],
);
