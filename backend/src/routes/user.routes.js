import express from "express";
import {
  getProfile,
  updateProfile,
  updateAddresses,
  addAddress,
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  blockUser,
  unblockUser,
  updateAvatar,
  followUser,
  unfollowUser,
  searchUsers,
  getSuggestions,
} from "../controllers/user.controller.js";
import { authenticate, optionalAuth } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();

// Static routes before parameterized :username
router.get("/search", searchUsers);
router.get("/suggestions", authenticate, getSuggestions);

router.put("/profile", authenticate, updateProfile);
router.put("/addresses", authenticate, updateAddresses);
router.post("/addresses", authenticate, addAddress);
router.put("/avatar", authenticate, upload.single("avatar"), updateAvatar);

// Wishlist & notify-when-available (FR-9)
router.get("/wishlist", authenticate, getWishlist);
router.post("/wishlist/:productId", authenticate, addToWishlist);
router.delete("/wishlist/:productId", authenticate, removeFromWishlist);

// Block / Follow
router.post("/block/:userId", authenticate, blockUser);
router.delete("/block/:userId", authenticate, unblockUser);
router.post("/:userId/follow", authenticate, followUser);
router.delete("/:userId/follow", authenticate, unfollowUser);

// Public profile lookup (keep last)
router.get("/:username", optionalAuth, getProfile);

export default router;
