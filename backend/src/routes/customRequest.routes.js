import express from "express";
import {
  createCustomRequest,
  listCustomRequests,
  getCustomRequestDetail,
  reviewCustomRequest,
  uploadDesignRevision,
  respondDesignRevision,
  sendQuote,
  respondQuote,
  postProductionUpdate,
  markCustomDelivered,
  confirmCustomCompletion,
  flagDeadlineRisk,
  consentReusableListing,
  publishCustomAsListing,
  cancelCustomRequest,
} from "../controllers/customOrder.controller.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);

router.post("/", createCustomRequest);
router.get("/", listCustomRequests);
router.get("/:id", getCustomRequestDetail);
router.put("/:id/review", reviewCustomRequest);
router.post("/:id/revisions", uploadDesignRevision);
router.put("/:id/revisions/:revId/respond", respondDesignRevision);
router.post("/:id/quotes", sendQuote);
router.put("/:id/quotes/:quoteId/respond", respondQuote);
router.post("/:id/production", postProductionUpdate);
router.put("/:id/deliver", markCustomDelivered);
router.put("/:id/complete", confirmCustomCompletion);
router.put("/:id/deadline-risk", flagDeadlineRisk);
router.put("/:id/reusable-consent", consentReusableListing);
router.post("/:id/publish-listing", publishCustomAsListing);
router.put("/:id/cancel", cancelCustomRequest);

export default router;
