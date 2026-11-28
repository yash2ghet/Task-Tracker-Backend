
import type { Request, Response } from "express";
import { asc, eq } from "drizzle-orm";
import { db } from "../config/db";
import { workflow } from "../db/schema";

type WorkflowNode = {
  id: string;
  type: string;
  position: {
    x: number;
    y: number;
  };
  data: {
    label: string;
    description: string;
  };
};

type WorkflowEdge = {
  id: string;
  type: string;
  source: string;
  target: string;
  data: {
    label: string;
    status: string;
  };
};

function isValidNodes(nodes: unknown): nodes is WorkflowNode[] {
  return (
    Array.isArray(nodes) &&
    nodes.every(
      (node) =>
        node &&
        typeof node.id === "string" &&
        ["employee", "manager", "admin"].includes(node.type) &&
        typeof node.position?.x === "number" &&
        typeof node.position?.y === "number" &&
        typeof node.data?.label === "string" &&
        typeof node.data?.description === "string"
    )
  );
}

function isValidEdges(edges: unknown): edges is WorkflowEdge[] {
  return (
    Array.isArray(edges) &&
    edges.every(
      (edge) =>
        edge &&
        typeof edge.id === "string" &&
        edge.type === "approval" &&
        typeof edge.source === "string" &&
        typeof edge.target === "string" &&
        typeof edge.data?.label === "string" &&
        ["approved", "rejected"].includes(edge.data?.status)
    )
  );
}

function isValidWorkflow(nodes: unknown, edges: unknown) {
  if (!isValidNodes(nodes) || !isValidEdges(edges)) {
    return false;
  }

  const nodeIds = new Set(nodes.map((node) => node.id));

  return edges.every(
    (edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target)
  );
}

export async function listWorkflows(_req: Request, res: Response) {
  const rows = await db
    .select()
    .from(workflow)
    .orderBy(asc(workflow.createdAt));

  return res.json(rows);
}

export async function getWorkflow(req: Request, res: Response) {
  const id = String(req.params.id);

  const [found] = await db
    .select()
    .from(workflow)
    .where(eq(workflow.id, id))
    .limit(1);

  if (!found) {
    return res.status(404).json({ message: "Workflow not found" });
  }

  return res.json(found);
}

export async function createWorkflow(req: Request, res: Response) {
  const { name, description, nodes, edges } = req.body ?? {};

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ message: "Workflow name is required" });
  }

  if (!isValidWorkflow(nodes, edges)) {
    return res.status(400).json({ message: "Invalid workflow nodes or edges" });
  }

  const [created] = await db
    .insert(workflow)
    .values({
      id: crypto.randomUUID(),
      name: name.trim(),
      description: typeof description === "string" ? description.trim() : null,
      nodes,
      edges,
      createdBy: res.locals.user.id,
    })
    .returning();

  return res.status(201).json(created);
}

export async function updateWorkflow(req: Request, res: Response) {
  const id = String(req.params.id);
  const { name, description, nodes, edges } = req.body ?? {};

  const changes: Partial<typeof workflow.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Invalid workflow name" });
    }

    changes.name = name.trim();
  }

  if (description !== undefined) {
    if (description !== null && typeof description !== "string") {
      return res.status(400).json({ message: "Invalid description" });
    }

    changes.description = typeof description === "string" ? description.trim() : null;
  }

  if (nodes !== undefined || edges !== undefined) {
    if (!isValidWorkflow(nodes, edges)) {
      return res.status(400).json({ message: "Invalid workflow nodes or edges" });
    }

    changes.nodes = nodes;
    changes.edges = edges;
  }

  if (Object.keys(changes).length === 1) {
    return res.status(400).json({ message: "No workflow changes provided" });
  }

  const [updated] = await db
    .update(workflow)
    .set(changes)
    .where(eq(workflow.id, id))
    .returning();

  if (!updated) {
    return res.status(404).json({ message: "Workflow not found" });
  }

  return res.json(updated);
}

export async function deleteWorkflow(req: Request, res: Response) {
  const id = String(req.params.id);

  const [deleted] = await db
    .delete(workflow)
    .where(eq(workflow.id, id))
    .returning({ id: workflow.id });

  if (!deleted) {
    return res.status(404).json({ message: "Workflow not found" });
  }

  return res.json({ message: "Workflow deleted" });
}
