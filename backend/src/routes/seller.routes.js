import express from "express";
import {
  applyAsSeller,
  getMySellerProfile,
  updateMySellerProfile,
  getSellerDashboard,
  getPublicSellerProfile,
} from "../controllers/seller.controller.js";
import { authenticate, requireSeller } from "../middleware/auth.js";
import {
  sellerApplyRules,
  validateBody,
  validateObjectIdParam,
} from "../middleware/validation.js";
import { sellerApplySchema } from "../utils/validators.js";

const router = express.Router();

router.post("/apply", authenticate, sellerApplyRules, validateBody(sellerApplySchema), applyAsSeller);
router.get("/dashboard", authenticate, requireSeller, getSellerDashboard);
router.get("/me/profile", authenticate, requireSeller, getMySellerProfile);
router.put("/me/profile", authenticate, requireSeller, updateMySellerProfile);
router.get("/:id", validateObjectIdParam("id"), getPublicSellerProfile);

export default router;
