import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const board = pgTable("board", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
