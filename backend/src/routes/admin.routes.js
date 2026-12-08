import express from "express";
import {
  getDashboardStats,
  getUsers,
  getUser,
  updateUser,
  suspendUser,
  getSellerApplications,
  reviewSellerApplication,
  getProducts,
  moderateListing,
  deleteProductAdmin,
  getAllTransactions,
  forceTransactionStatus,
  exportReconciliation,
  getPlatformSettings,
  updatePlatformSetting,
  upsertCollection,
  upsertContent,
  removeReviewAdmin,
  getAuditLogs,
  getReports,
  broadcastNotification,
} from "../controllers/admin.controller.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);
router.use(requireAdmin);

// Analytics & Reports
router.get("/stats", getDashboardStats);
router.get("/reports", getReports);
router.get("/audit-logs", getAuditLogs);

// Users
router.get("/users", getUsers);
router.get("/users/:id", getUser);
router.put("/users/:id", updateUser);
router.put("/users/:id/suspend", suspendUser);

// Sellers
router.get("/sellers", getSellerApplications);
router.put("/sellers/:id/review", reviewSellerApplication);

// Listings
router.get("/products", getProducts);
router.get("/listings", getProducts);
router.put("/listings/:id/moderate", moderateListing);
router.delete("/products/:id", deleteProductAdmin);

// Transactions oversight
router.get("/transactions", getAllTransactions);
router.put("/transactions/:refType/:refId/status", forceTransactionStatus);

// Finance & Settings
router.get("/finance/reconciliation", exportReconciliation);
router.get("/settings", getPlatformSettings);
router.put("/settings/:key", updatePlatformSetting);

// Content & Collections & Reviews
router.post("/collections", upsertCollection);
router.put("/collections/:id", upsertCollection);
router.post("/content", upsertContent);
router.put("/content/:id", upsertContent);
router.put("/reviews/:id/remove", removeReviewAdmin);

// Broadcast
router.post("/broadcast", broadcastNotification);

export default router;
