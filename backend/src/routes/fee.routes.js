import express from "express";
import {
  getFeeLedger,
  settleFeeEntry,
  settleSellerFees,
  suspendOverdueSeller,
} from "../controllers/fee.controller.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getFeeLedger);
router.put("/:id/settle", requireAdmin, settleFeeEntry);
router.post("/seller/:sellerId/settle-all", requireAdmin, settleSellerFees);
router.post("/seller/:sellerId/suspend-overdue", requireAdmin, suspendOverdueSeller);

export default router;
