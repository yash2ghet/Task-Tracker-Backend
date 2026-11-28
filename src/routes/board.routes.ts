import { Router } from "express";

import {
  listBoards,
  createBoard,
  getBoard,
  createColumn,
  reorderColumns,
  updateBoard,
  deleteBoard,
  updateColumn,
  deleteColumn,
} from "../controllers/board.controller";

import {
  requireAuth,
  checkPermission,
} from "../middleware/auth-middleware";

const router = Router();

router.use(requireAuth);

router.get("/", listBoards);

router.post(
  "/",
  checkPermission("task:create"),
  createBoard
);

router.get("/:id", getBoard);

router.post(
  "/:id/columns",
  checkPermission("task:create"),
  createColumn
);

router.patch(
  "/:id/columns/order",
  checkPermission("task:update"),
  reorderColumns
);

router.patch(
  "/:id",
  checkPermission("task:update"),
  updateBoard
);

router.delete(
  "/:id",
  checkPermission("task:delete"),
  deleteBoard
);

router.patch(
  "/:id/columns/:columnId",
  checkPermission("task:update"),
  updateColumn
);

router.delete(
  "/:id/columns/:columnId",
  checkPermission("task:delete"),
  deleteColumn
);
export default router;