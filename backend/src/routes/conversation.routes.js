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

const router = express.Router();

router.use(authenticate);

router.get("/quick-replies", requireSeller, getQuickReplies);
router.put("/quick-replies", requireSeller, saveQuickReplies);

router.post("/", createOrGetConversation);
router.get("/", getConversations);
router.get("/:conversationId/messages", getConversationMessages);
router.post("/:conversationId/messages", (req, res, next) => {
  req.body.conversationId = req.params.conversationId;
  return sendMessage(req, res, next);
});
router.put("/:conversationId/mute", muteConversation);
router.put("/:conversationId/block", blockConversation);
router.post("/:conversationId/report", reportConversation);

export default router;
