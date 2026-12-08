import express from "express";
import {
  createPaymentRecord,
  getPaymentsByRef,
  markPaymentPaid,
  confirmPaymentReceipt,
  recordPaymentRefund,
  handleProviderWebhook,
} from "../controllers/payment.controller.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

router.post("/webhook/:provider", handleProviderWebhook);

router.use(authenticate);
router.post("/", createPaymentRecord);
router.get("/ref/:refType/:refId", getPaymentsByRef);
router.put("/:id/mark-paid", markPaymentPaid);
router.put("/:id/confirm", confirmPaymentReceipt);
router.put("/:id/refund", recordPaymentRefund);

export default router;
