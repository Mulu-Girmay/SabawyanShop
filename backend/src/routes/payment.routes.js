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
import {
  validateBody,
  validateObjectIdParam,
  paymentMarkPaidRules,
} from "../middleware/validation.js";
import { paymentRecordSchema } from "../utils/validators.js";

const router = express.Router();

router.post("/webhook/:provider", handleProviderWebhook);

router.use(authenticate);
router.post("/", validateBody(paymentRecordSchema), createPaymentRecord);
router.get("/ref/:refType/:refId", validateObjectIdParam("refId"), getPaymentsByRef);
router.put("/:id/mark-paid", paymentMarkPaidRules, markPaymentPaid);
router.put("/:id/confirm", validateObjectIdParam("id"), confirmPaymentReceipt);
router.put("/:id/refund", validateObjectIdParam("id"), recordPaymentRefund);

export default router;
