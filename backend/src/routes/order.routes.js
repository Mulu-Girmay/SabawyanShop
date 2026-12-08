import express from "express";
import {
  createOrder,
  getOrders,
  getOrder,
  updateOrderStatus,
  confirmOrderDelivery,
  requestOrderReturn,
  cancelOrder,
  getOrderStats,
} from "../controllers/order.controller.js";
import { authenticate } from "../middleware/auth.js";
import {
  orderCreateRules,
  validateBody,
  validateObjectIdParam,
} from "../middleware/validation.js";
import { orderSchema } from "../utils/validators.js";

const router = express.Router();

router.use(authenticate);

router.post("/", orderCreateRules, validateBody(orderSchema), createOrder);
router.get("/", getOrders);
router.get("/stats", getOrderStats);
router.get("/:id", validateObjectIdParam("id"), getOrder);
router.put("/:id/status", validateObjectIdParam("id"), updateOrderStatus);
router.put("/:id/confirm-delivery", validateObjectIdParam("id"), confirmOrderDelivery);
router.post("/:id/return-request", validateObjectIdParam("id"), requestOrderReturn);
router.put("/:id/cancel", validateObjectIdParam("id"), cancelOrder);

export default router;
