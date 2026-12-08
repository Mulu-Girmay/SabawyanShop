import express from "express";
import {
  openDispute,
  getMyDisputes,
  getDisputeDetail,
  addDisputeEvidence,
  resolveDispute,
} from "../controllers/dispute.controller.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);

router.post("/", openDispute);
router.get("/", getMyDisputes);
router.get("/:id", getDisputeDetail);
router.post("/:id/evidence", addDisputeEvidence);
router.put("/:id/resolve", requireAdmin, resolveDispute);

export default router;
