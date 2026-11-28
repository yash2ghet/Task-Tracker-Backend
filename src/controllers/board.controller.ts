import type { Request, Response } from "express";
import { asc, eq, sql } from "drizzle-orm";
import { and, ne, inArray } from "drizzle-orm";
import { db } from "../config/db";
import { board, boardColumn, task } from "../db/schema";

export async function listBoards(_req: Request, res: Response) {
  const rows = await db.select().from(board).orderBy(asc(board.createdAt));
  return res.json(rows);
}

export async function createBoard(req: Request, res: Response) {
  const { name, description } = req.body ?? {};
  if (typeof name !== "string" || !name.trim()) return res.status(400).json({ message: "Board name is required" });
  const created = await db.transaction(async (tx) => {
    const [newBoard] = await tx.insert(board).values({ id: crypto.randomUUID(), name: name.trim(), description: typeof description === "string" ? description : null }).returning();
    await tx.insert(boardColumn).values([
      { id: crypto.randomUUID(), boardId: newBoard.id, title: "Backlog", color: "#94a3b8", position: 0 },
      { id: crypto.randomUUID(), boardId: newBoard.id, title: "Todo", color: "#64748b", position: 1 },
      { id: crypto.randomUUID(), boardId: newBoard.id, title: "In Progress", color: "#3b82f6", position: 2 },
      { id: crypto.randomUUID(), boardId: newBoard.id, title: "Review", color: "#a855f7", position: 3 },
      { id: crypto.randomUUID(), boardId: newBoard.id, title: "Done", color: "#22c55e", position: 4 },
    ]);
    return newBoard;
  });
  return res.status(201).json(created);
}

export async function getBoard(req: Request, res: Response) {
  const id = String(req.params.id);
  const [found] = await db.select().from(board).where(eq(board.id, id)).limit(1);
  if (!found) return res.status(404).json({ message: "Board not found" });
  const columns = await db.select().from(boardColumn).where(eq(boardColumn.boardId, id)).orderBy(asc(boardColumn.position));
  const tasks = await db.select().from(task).where(sql`${task.columnId} in (select id from board_column where board_id = ${id})`).orderBy(asc(task.position));
  return res.json({ ...found, columns, tasks });
}

export async function createColumn(req: Request, res: Response) {
  const boardId = String(req.params.id);
  const { title, color } = req.body ?? {};
  if (typeof title !== "string" || !title.trim()) return res.status(400).json({ message: "Column title is required" });
  const [found] = await db.select({ id: board.id }).from(board).where(eq(board.id, boardId)).limit(1);
  if (!found) return res.status(404).json({ message: "Board not found" });
  const [{ next }] = await db.select({ next: sql<number>`coalesce(max(${boardColumn.position}), -1) + 1` }).from(boardColumn).where(eq(boardColumn.boardId, boardId));
  const [created] = await db.insert(boardColumn).values({ id: crypto.randomUUID(), boardId, title: title.trim(), color: typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#64748b", position: Number(next) }).returning();
  return res.status(201).json(created);
}

export async function reorderColumns(req: Request, res: Response) {
  const boardId = String(req.params.id);
  const ids: unknown = req.body?.columnIds;
  if (!Array.isArray(ids) || ids.some(id => typeof id !== "string") || new Set(ids).size !== ids.length) return res.status(400).json({ message: "columnIds must be unique IDs" });
  const existing = await db.select({ id: boardColumn.id }).from(boardColumn).where(eq(boardColumn.boardId, boardId));
  if (ids.length !== existing.length || existing.some(c => !ids.includes(c.id))) return res.status(400).json({ message: "Provide every column ID for this board" });
  await db.transaction(async tx => {
    for (let i = 0; i < ids.length; i++) await tx.update(boardColumn).set({ position: i }).where(eq(boardColumn.id, ids[i]));
  });
  return res.json({ message: "Column order updated" });
}


export async function updateBoard(req: Request, res: Response) {
  const id = String(req.params.id);
  const { name, description } = req.body ?? {};

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({
      message: "Board name is required",
    });
  }

  const [updated] = await db
    .update(board)
    .set({
      name: name.trim(),
      description:
        typeof description === "string"
          ? description
          : null,
    })
    .where(eq(board.id, id))
    .returning();

  if (!updated) {
    return res.status(404).json({
      message: "Board not found",
    });
  }

  return res.json(updated);
}

export async function deleteBoard(req: Request, res: Response) {
  const id = String(req.params.id);

  const columns = await db
    .select({ id: boardColumn.id })
    .from(boardColumn)
    .where(eq(boardColumn.boardId, id));

  // Do not silently delete tasks belonging to this board.
  if (columns.length > 0) {
    const columnIds = columns.map((column) => column.id);

    const existingTasks = await db
      .select({ id: task.id })
      .from(task)
      .where(inArray(task.columnId, columnIds))
      .limit(1);

    if (existingTasks.length > 0) {
      return res.status(409).json({
        message: "Move or delete the board's tasks before deleting the board",
      });
    }
  }

  const [deleted] = await db
    .delete(board)
    .where(eq(board.id, id))
    .returning();

  if (!deleted) {
    return res.status(404).json({
      message: "Board not found",
    });
  }

  return res.json({ message: "Board deleted" });
}

export async function updateColumn(req: Request, res: Response) {
  const boardId = String(req.params.id);
  const columnId = String(req.params.columnId);
  const { title, color } = req.body ?? {};

  if (title === undefined && color === undefined) {
    return res.status(400).json({
      message: "Provide a title or color",
    });
  }

  if (
    title !== undefined &&
    (typeof title !== "string" || !title.trim())
  ) {
    return res.status(400).json({
      message: "Invalid column title",
    });
  }

  if (
    color !== undefined &&
    (typeof color !== "string" ||
      !/^#[0-9a-fA-F]{6}$/.test(color))
  ) {
    return res.status(400).json({
      message: "Invalid column color",
    });
  }

  const [updated] = await db
    .update(boardColumn)
    .set({
      ...(title !== undefined ? { title: title.trim() } : {}),
      ...(color !== undefined ? { color } : {}),
    })
    .where(
      and(
        eq(boardColumn.id, columnId),
        eq(boardColumn.boardId, boardId)
      )
    )
    .returning();

  if (!updated) {
    return res.status(404).json({
      message: "Column not found",
    });
  }

  return res.json(updated);
}

export async function deleteColumn(req: Request, res: Response) {
  const boardId = String(req.params.id);
  const columnId = String(req.params.columnId);

  const existingTasks = await db
    .select({ id: task.id })
    .from(task)
    .where(eq(task.columnId, columnId))
    .limit(1);

  if (existingTasks.length > 0) {
    return res.status(409).json({
      message: "Move or delete the tasks before deleting this column",
    });
  }

  const [deleted] = await db
    .delete(boardColumn)
    .where(
      and(
        eq(boardColumn.id, columnId),
        eq(boardColumn.boardId, boardId)
      )
    )
    .returning();

  if (!deleted) {
    return res.status(404).json({
      message: "Column not found",
    });
  }

  return res.json({ message: "Column deleted" });
}
