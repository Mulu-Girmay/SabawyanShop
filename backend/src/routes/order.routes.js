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

const router = express.Router();

router.use(authenticate);

router.post("/", createOrder);
router.get("/", getOrders);
router.get("/stats", getOrderStats);
router.get("/:id", getOrder);
router.put("/:id/status", updateOrderStatus);
router.put("/:id/confirm-delivery", confirmOrderDelivery);
router.post("/:id/return-request", requestOrderReturn);
router.put("/:id/cancel", cancelOrder);

export default router;
