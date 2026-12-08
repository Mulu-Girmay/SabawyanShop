import express from "express";
import {
  createProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  uploadProductImages,
  getProductsBySeller,
  getListingAvailability,
  blockListingDates,
  unblockListingDates,
} from "../controllers/product.controller.js";
import { authenticate, optionalAuth, requireSeller } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();

// Public routes (optionalAuth allows seller to filter includePending=true for own listings)
router.get("/", optionalAuth, getProducts);
router.get("/seller/:sellerId", getProductsBySeller);
router.get("/:id/availability", getListingAvailability);
router.get("/:id", getProduct);

// Protected routes (approved seller)
router.post("/", authenticate, requireSeller, createProduct);
router.put("/:id", authenticate, requireSeller, updateProduct);
router.delete("/:id", authenticate, requireSeller, deleteProduct);
router.post("/:id/availability/block", authenticate, requireSeller, blockListingDates);
router.delete(
  "/:id/availability/block/:blockId",
  authenticate,
  requireSeller,
  unblockListingDates,
);
router.post(
  "/:id/images",
  authenticate,
  requireSeller,
  upload.array("images", 8),
  uploadProductImages,
);

export default router;
