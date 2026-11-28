import type { Request, Response } from "express";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "../config/db";
import { boardColumn, task } from "../db/schema";

const priorities = ["low", "medium", "high"];
const statuses = ["pending", "in_progress", "completed"] as const;

export async function listTasks(_req: Request, res: Response) {
  return res.json(await db.select().from(task).orderBy(asc(task.createdAt)));
}

export async function getTask(req: Request, res: Response) {
  const [found] = await db.select().from(task).where(eq(task.id, String(req.params.id))).limit(1);
  return found ? res.json(found) : res.status(404).json({ message: "Task not found" });
}

export async function createTask(req: Request, res: Response) {
  const { title, description, columnId, priority = "medium" } = req.body ?? {};
  if (typeof title !== "string" || !title.trim() || typeof columnId !== "string") return res.status(400).json({ message: "title and columnId are required" });
  if (!priorities.includes(priority)) return res.status(400).json({ message: "Invalid priority" });
  const [column] = await db.select({ id: boardColumn.id }).from(boardColumn).where(eq(boardColumn.id, columnId)).limit(1);
  if (!column) return res.status(404).json({ message: "Column not found" });
  const [{ next }] = await db.select({ next: sql<number>`coalesce(max(${task.position}), -1) + 1` }).from(task).where(eq(task.columnId, columnId));
  const [created] = await db.insert(task).values({ id: crypto.randomUUID(), title: title.trim(), description: typeof description === "string" ? description : null, priority, columnId, position: Number(next) }).returning();
  return res.status(201).json(created);
}

export async function updateTask(req: Request, res: Response) {
  const { title, description, priority, status } = req.body ?? {};
  const changes: Partial<typeof task.$inferInsert> = { updatedAt: new Date() };
  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) return res.status(400).json({ message: "Invalid title" });
    changes.title = title.trim();
  }
  if (description !== undefined) {
    if (description !== null && typeof description !== "string") return res.status(400).json({ message: "Invalid description" });
    changes.description = description;
  }
  if (priority !== undefined) {
    if (!priorities.includes(priority)) return res.status(400).json({ message: "Invalid priority" });
    changes.priority = priority;
  }
  if (status !== undefined) {
    if (!statuses.includes(status)) return res.status(400).json({ message: "Invalid status" });
    changes.status = status;
  }
  const [updated] = await db.update(task).set(changes).where(eq(task.id, String(req.params.id))).returning();
  return updated ? res.json(updated) : res.status(404).json({ message: "Task not found" });
}

export async function moveTask(req: Request, res: Response) {
  const id = String(req.params.id);
  const { columnId, position } = req.body ?? {};
  if (typeof columnId !== "string" || !Number.isInteger(position) || position < 0) return res.status(400).json({ message: "columnId and non-negative integer position are required" });
  const [current] = await db.select().from(task).where(eq(task.id, id)).limit(1);
  const [destination] = await db.select().from(boardColumn).where(eq(boardColumn.id, columnId)).limit(1);
  if (!current || !destination) return res.status(404).json({ message: "Task or column not found" });
  if (current.columnId) {
    const [origin] = await db.select().from(boardColumn).where(eq(boardColumn.id, current.columnId)).limit(1);
    if (origin && origin.boardId !== destination.boardId) return res.status(400).json({ message: "Cannot move tasks between boards" });
  }
  await db.transaction(async tx => {
    const sourceId = current.columnId;
    const targetTasks = await tx.select({ id: task.id }).from(task).where(eq(task.columnId, columnId)).orderBy(asc(task.position), asc(task.createdAt));
    const targetIds = targetTasks.map(t => t.id).filter(taskId => taskId !== id);
    targetIds.splice(Math.min(position, targetIds.length), 0, id);
    if (sourceId && sourceId !== columnId) {
      const oldTasks = await tx.select({ id: task.id }).from(task).where(eq(task.columnId, sourceId)).orderBy(asc(task.position), asc(task.createdAt));
      const remaining = oldTasks.filter(t => t.id !== id);
      for (let i = 0; i < remaining.length; i++) await tx.update(task).set({ position: i }).where(eq(task.id, remaining[i].id));
    }
    for (let i = 0; i < targetIds.length; i++) await tx.update(task).set({ columnId, position: i, updatedAt: new Date() }).where(eq(task.id, targetIds[i]));
  });
  const [updated] = await db.select().from(task).where(eq(task.id, id));
  return res.json(updated);
}

export async function deleteTask(req: Request, res: Response) {
  const [deleted] = await db.delete(task).where(eq(task.id, String(req.params.id))).returning();
  return deleted ? res.json({ message: "Task deleted" }) : res.status(404).json({ message: "Task not found" });
}
