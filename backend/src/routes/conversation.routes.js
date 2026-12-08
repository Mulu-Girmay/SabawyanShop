import express from "express";
import {
  createOrGetConversation,
  getConversations,
  getConversationMessages,
  sendMessage,
  muteConversation,
  blockConversation,
  reportConversation,
  getQuickReplies,
  saveQuickReplies,
} from "../controllers/chat.controller.js";
import { authenticate, requireSeller } from "../middleware/auth.js";
import {
  chatMessageRules,
  validateObjectIdParam,
} from "../middleware/validation.js";

const router = express.Router();

router.use(authenticate);

router.get("/quick-replies", requireSeller, getQuickReplies);
router.put("/quick-replies", requireSeller, saveQuickReplies);

router.post("/", createOrGetConversation);
router.get("/", getConversations);
router.get(
  "/:conversationId/messages",
  validateObjectIdParam("conversationId"),
  getConversationMessages,
);
router.post(
  "/:conversationId/messages",
  chatMessageRules,
  (req, res, next) => {
    req.body.conversationId = req.params.conversationId;
    return sendMessage(req, res, next);
  },
);
router.put("/:conversationId/mute", validateObjectIdParam("conversationId"), muteConversation);
router.put("/:conversationId/block", validateObjectIdParam("conversationId"), blockConversation);
router.post("/:conversationId/report", validateObjectIdParam("conversationId"), reportConversation);

export default router;
