import express from "express";
import {
  createReview,
  getReviewsForTarget,
  replyToReview,
} from "../controllers/review.controller.js";
import { authenticate, optionalAuth } from "../middleware/auth.js";

const router = express.Router();

router.get("/:targetType/:targetId", optionalAuth, getReviewsForTarget);
router.post("/", authenticate, createReview);
router.put("/:id/reply", authenticate, replyToReview);

export default router;
