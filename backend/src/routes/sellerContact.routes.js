import express from "express";
import {
  listSellerContacts,
  createSellerContact,
  updateSellerContact,
  deleteSellerContact,
} from "../controllers/customOrder.controller.js";
import { authenticate, requireSeller } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate, requireSeller);

router.get("/", listSellerContacts);
router.post("/", createSellerContact);
router.put("/:id", updateSellerContact);
router.delete("/:id", deleteSellerContact);

export default router;
