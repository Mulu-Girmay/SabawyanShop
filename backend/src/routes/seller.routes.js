import express from "express";
import {
  applyAsSeller,
  getMySellerProfile,
  updateMySellerProfile,
  getSellerDashboard,
  getPublicSellerProfile,
} from "../controllers/seller.controller.js";
import { authenticate, requireSeller } from "../middleware/auth.js";

const router = express.Router();

router.post("/apply", authenticate, applyAsSeller);
router.get("/dashboard", authenticate, requireSeller, getSellerDashboard);
router.get("/me/profile", authenticate, requireSeller, getMySellerProfile);
router.put("/me/profile", authenticate, requireSeller, updateMySellerProfile);
router.get("/:id", getPublicSellerProfile);

export default router;
