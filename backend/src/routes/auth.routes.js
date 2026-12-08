import express from "express";
import {
  register,
  login,
  verify2FA,
  toggleAdmin2FA,
  sendOtp,
  verifyOtp,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
  getCurrentUser,
  verifyEmail,
} from "../controllers/auth.controller.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: "Too many attempts, please try again later",
});

// Public routes
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/verify-2fa", authLimiter, verify2FA);
router.post("/otp/send", authLimiter, sendOtp);
router.post("/otp/verify", authLimiter, verifyOtp);
router.post("/refresh-token", refreshToken);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/verify-email/:token", verifyEmail);

// Protected routes
router.get("/me", authenticate, getCurrentUser);
router.post("/logout", authenticate, logout);
router.put("/admin/2fa", authenticate, requireAdmin, toggleAdmin2FA);

export default router;
