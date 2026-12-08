import * as authService from "../services/auth.service.js";
import { validateRegistration, validateLogin } from "../utils/validators.js";
import logger from "../utils/logger.js";
import User from "../models/User.js";

export const register = async (req, res, next) => {
  try {
    const { error } = validateRegistration(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message,
      });
    }

    const result = await authService.register(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result,
    });
  } catch (error) {
    logger.error("Register controller error:", error);
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { error } = validateLogin(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message,
      });
    }

    const identifier = req.body.identifier || req.body.email || req.body.phone;
    const result = await authService.login(identifier, req.body.password);

    res.json({
      success: true,
      message: result.requires2FA ? "2FA code required" : "Login successful",
      data: result,
    });
  } catch (error) {
    logger.error("Login controller error:", error);
    next(error);
  }
};

export const verify2FA = async (req, res, next) => {
  try {
    const { tempToken, code } = req.body;
    if (!tempToken || !code) {
      return res.status(400).json({
        success: false,
        error: "tempToken and code are required",
      });
    }
    const result = await authService.verifyAdmin2FA(tempToken, code);
    res.json({
      success: true,
      message: "2FA verified",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleAdmin2FA = async (req, res, next) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Admin access required" });
    }
    const { enabled } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { "adminSecurity.twoFactorEnabled": Boolean(enabled) },
      { new: true },
    ).select("-password");

    res.json({
      success: true,
      message: `Admin 2FA ${enabled ? "enabled" : "disabled"}`,
      data: { twoFactorEnabled: user.adminSecurity?.twoFactorEnabled },
    });
  } catch (error) {
    next(error);
  }
};

export const sendOtp = async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ success: false, error: "Phone number is required" });
    }
    const result = await authService.sendPhoneOtp(phone);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      return res.status(400).json({ success: false, error: "Phone and OTP are required" });
    }
    const result = await authService.verifyPhoneOtp(phone, otp);
    res.json({ success: true, message: "Phone verified", data: result });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: "Refresh token required",
      });
    }

    const tokens = await authService.refreshToken(refreshToken);

    res.json({
      success: true,
      data: tokens,
    });
  } catch (error) {
    logger.error("Refresh token controller error:", error);
    next(error);
  }
};

export const logout = async (req, res) => {
  res.json({
    success: true,
    message: "Logged out successfully",
  });
};

export const forgotPassword = async (req, res, next) => {
  try {
    const identifier = req.body.email || req.body.phone || req.body.identifier;
    if (!identifier) {
      return res.status(400).json({
        success: false,
        error: "Email or phone is required",
      });
    }

    const result = await authService.forgotPassword(identifier);
    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error("Forgot password controller error:", error);
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({
        success: false,
        error: "Token and password required",
      });
    }

    await authService.resetPassword(token, password);

    res.json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    logger.error("Reset password controller error:", error);
    next(error);
  }
};

export const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password")
      .populate("followers", "username fullName avatar")
      .populate("following", "username fullName avatar");

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    logger.error("Get current user error:", error);
    next(error);
  }
};

export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerified: false,
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        error: "Invalid verification token",
      });
    }

    user.emailVerified = true;
    user.isVerified = true;
    user.emailVerificationToken = undefined;
    await user.save();

    res.json({
      success: true,
      message: "Email verified successfully",
    });
  } catch (error) {
    logger.error("Verify email error:", error);
    next(error);
  }
};
