import { Router } from "express";
import { requireAuth, checkPermission } from "../middleware/auth-middleware";
import * as controller from "../controllers/task.controller";

const router = Router();
router.use(requireAuth);
router.get("/", checkPermission("task:list"), controller.listTasks);
router.get("/:id", checkPermission("task:get"), controller.getTask);
router.post("/", checkPermission("task:create"), controller.createTask);
router.patch("/:id", checkPermission("task:update"), controller.updateTask);
router.patch("/:id/move", checkPermission("task:update"), controller.moveTask);
router.delete("/:id", checkPermission("task:delete"), controller.deleteTask);
export default router;
