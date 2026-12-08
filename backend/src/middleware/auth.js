import jwt from "jsonwebtoken";
import User from "../models/User.js";
import logger from "../utils/logger.js";

const buildReqUser = (user) => {
  const roles = new Set(user.roles || ["user"]);
  if (user.isSeller) roles.add("seller");
  if (user.isAdmin) roles.add("admin");
  if (user.adminSecurity?.adminTier) roles.add(user.adminSecurity.adminTier);

  return {
    id: user._id.toString(),
    _id: user._id,
    email: user.email,
    phone: user.phone,
    username: user.username,
    roles: Array.from(roles),
    isSeller: Boolean(user.isSeller || roles.has("seller")),
    isAdmin: Boolean(
      user.isAdmin ||
        roles.has("admin") ||
        roles.has("super_admin") ||
        roles.has("staff_admin"),
    ),
    isSuperAdmin: Boolean(
      roles.has("super_admin") || user.adminSecurity?.adminTier === "super_admin",
    ),
    sellerStatus: user.sellerProfile?.verificationStatus || null,
    isVerified: user.isVerified,
    fullName: user.fullName,
    language: user.language || "en",
  };
};

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        error: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.purpose === "2fa_pending") {
      return res.status(401).json({
        success: false,
        error: "Two-factor authentication verification required",
      });
    }

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        error: "User not found",
      });
    }

    if (!user.isActive || user.status === "suspended") {
      return res.status(403).json({
        success: false,
        error: "Account is suspended or deactivated",
      });
    }

    req.user = buildReqUser(user);
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        error: "Token expired",
      });
    }

    logger.error("Auth middleware error:", error);
    return res.status(401).json({
      success: false,
      error: "Invalid token",
    });
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next();
    }
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.purpose === "2fa_pending") return next();
    const user = await User.findById(decoded.id).select("-password");
    if (user && user.isActive && user.status !== "suspended") {
      req.user = buildReqUser(user);
    }
  } catch {
    // Ignore invalid optional tokens; treat as guest
  }
  next();
};

export const requireSeller = (req, res, next) => {
  if (!req.user?.isSeller) {
    return res.status(403).json({
      success: false,
      error: "Approved seller account required",
    });
  }
  if (
    req.user.sellerStatus &&
    req.user.sellerStatus !== "approved" &&
    !req.user.isAdmin
  ) {
    return res.status(403).json({
      success: false,
      error: `Seller account status is '${req.user.sellerStatus}'. Admin approval required.`,
    });
  }
  next();
};

export const requireAdmin = (req, res, next) => {
  if (!req.user?.isAdmin) {
    return res.status(403).json({
      success: false,
      error: "Admin access required",
    });
  }
  next();
};

export const requireSuperAdmin = (req, res, next) => {
  if (!req.user?.isAdmin || !req.user?.isSuperAdmin) {
    return res.status(403).json({
      success: false,
      error: "Super-admin access required",
    });
  }
  next();
};

export const requireRoles = (...allowedRoles) => (req, res, next) => {
  const userRoles = req.user?.roles || [];
  const ok = allowedRoles.some((r) => userRoles.includes(r));
  if (!ok) {
    return res.status(403).json({
      success: false,
      error: "Insufficient permissions",
    });
  }
  next();
};
