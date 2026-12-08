import express from "express";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from "../controllers/cart.controller.js";
import { authenticate } from "../middleware/auth.js";
import {
  cartAddRules,
  cartUpdateRules,
  validateObjectIdParam,
} from "../middleware/validation.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getCart);
router.post("/", cartAddRules, addToCart);
router.put("/:productId", cartUpdateRules, updateCartItem);
router.delete("/clear", clearCart);
router.delete("/:productId", validateObjectIdParam("productId"), removeFromCart);

export default router;
