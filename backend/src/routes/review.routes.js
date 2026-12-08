import express from "express";
import {
  createReview,
  getReviewsForTarget,
  replyToReview,
} from "../controllers/review.controller.js";
import { authenticate, optionalAuth } from "../middleware/auth.js";
import {
  reviewCreateRules,
  validateBody,
  validateObjectIdParam,
} from "../middleware/validation.js";
import { reviewSchema } from "../utils/validators.js";

const router = express.Router();

router.get("/:targetType/:targetId", validateObjectIdParam("targetId"), optionalAuth, getReviewsForTarget);
router.post("/", authenticate, reviewCreateRules, validateBody(reviewSchema), createReview);
router.put("/:id/reply", authenticate, validateObjectIdParam("id"), replyToReview);

export default router;
