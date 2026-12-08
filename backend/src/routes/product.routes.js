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
import {
  validateBody,
  validateObjectIdParam,
  paginationQueryRules,
} from "../middleware/validation.js";
import { productSchema } from "../utils/validators.js";

const router = express.Router();

// Public routes
router.get("/", paginationQueryRules, optionalAuth, getProducts);
router.get("/seller/:sellerId", validateObjectIdParam("sellerId"), getProductsBySeller);
router.get("/:id/availability", validateObjectIdParam("id"), getListingAvailability);
router.get("/:id", validateObjectIdParam("id"), getProduct);

// Protected routes (approved seller)
router.post("/", authenticate, requireSeller, validateBody(productSchema), createProduct);
router.put("/:id", authenticate, requireSeller, validateObjectIdParam("id"), updateProduct);
router.delete("/:id", authenticate, requireSeller, validateObjectIdParam("id"), deleteProduct);
router.post(
  "/:id/availability/block",
  authenticate,
  requireSeller,
  validateObjectIdParam("id"),
  blockListingDates,
);
router.delete(
  "/:id/availability/block/:blockId",
  authenticate,
  requireSeller,
  validateObjectIdParam("id"),
  validateObjectIdParam("blockId"),
  unblockListingDates,
);
router.post(
  "/:id/images",
  authenticate,
  requireSeller,
  validateObjectIdParam("id"),
  upload.array("images", 8),
  uploadProductImages,
);

export default router;
