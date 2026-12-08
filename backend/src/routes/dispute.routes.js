import express from "express";
import {
  openDispute,
  getMyDisputes,
  getDisputeDetail,
  addDisputeEvidence,
  resolveDispute,
} from "../controllers/dispute.controller.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import {
  disputeOpenRules,
  validateBody,
  validateObjectIdParam,
} from "../middleware/validation.js";
import { disputeSchema } from "../utils/validators.js";

const router = express.Router();

router.use(authenticate);

router.post("/", disputeOpenRules, validateBody(disputeSchema), openDispute);
router.get("/", getMyDisputes);
router.get("/:id", validateObjectIdParam("id"), getDisputeDetail);
router.post("/:id/evidence", validateObjectIdParam("id"), addDisputeEvidence);
router.put("/:id/resolve", requireAdmin, validateObjectIdParam("id"), resolveDispute);

export default router;
