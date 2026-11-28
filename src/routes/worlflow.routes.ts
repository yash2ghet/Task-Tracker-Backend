import { Router } from "express";

import {
  createWorkflow,
  deleteWorkflow,
  getWorkflow,
  listWorkflows,
  updateWorkflow,
} from "../controllers/workflow.controller";
import {
  checkPermission,
  requireAuth,
} from "../middleware/auth-middleware";

const router = Router();

router.use(requireAuth);

router.get("/", checkPermission("workflow:list"), listWorkflows);
router.post("/", checkPermission("workflow:create"), createWorkflow);
router.get("/:id", checkPermission("workflow:get"), getWorkflow);
router.patch("/:id", checkPermission("workflow:update"), updateWorkflow);
router.delete("/:id", checkPermission("workflow:delete"), deleteWorkflow);

export default router;
