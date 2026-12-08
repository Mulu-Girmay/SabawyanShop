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
import {
  customRequestRules,
  validateBody,
  validateObjectIdParam,
} from "../middleware/validation.js";
import { customRequestSchema, quoteSchema } from "../utils/validators.js";

const router = express.Router();

router.use(authenticate);

router.post("/", customRequestRules, validateBody(customRequestSchema), createCustomRequest);
router.get("/", listCustomRequests);
router.get("/:id", validateObjectIdParam("id"), getCustomRequestDetail);
router.put("/:id/review", validateObjectIdParam("id"), reviewCustomRequest);
router.post("/:id/revisions", validateObjectIdParam("id"), uploadDesignRevision);
router.put(
  "/:id/revisions/:revId/respond",
  validateObjectIdParam("id"),
  validateObjectIdParam("revId"),
  respondDesignRevision,
);
router.post("/:id/quotes", validateObjectIdParam("id"), validateBody(quoteSchema), sendQuote);
router.put(
  "/:id/quotes/:quoteId/respond",
  validateObjectIdParam("id"),
  validateObjectIdParam("quoteId"),
  respondQuote,
);
router.post("/:id/production", validateObjectIdParam("id"), postProductionUpdate);
router.put("/:id/deliver", validateObjectIdParam("id"), markCustomDelivered);
router.put("/:id/complete", validateObjectIdParam("id"), confirmCustomCompletion);
router.put("/:id/deadline-risk", validateObjectIdParam("id"), flagDeadlineRisk);
router.put("/:id/reusable-consent", validateObjectIdParam("id"), consentReusableListing);
router.post("/:id/publish-listing", validateObjectIdParam("id"), publishCustomAsListing);
router.put("/:id/cancel", validateObjectIdParam("id"), cancelCustomRequest);

export default router;
