import { index, integer, pgTable, text } from "drizzle-orm/pg-core";
import { board } from "./board";

export const boardColumn = pgTable("board_column", {
  id: text("id").primaryKey(),
  boardId: text("board_id").notNull().references(() => board.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  color: text("color").notNull().default("#64748b"),
  position: integer("position").notNull().default(0),
}, (table) => [index("board_column_board_idx").on(table.boardId)]);
