import User from "../models/User.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { sendEmail, sendWelcomeEmail } from "../utils/email.js";
import logger from "../utils/logger.js";
import bcrypt from "bcryptjs";

const generateTokens = (user) => {
  const payload = {
    id: user._id,
    email: user.email,
    phone: user.phone,
    username: user.username,
    roles: user.roles || ["user"],
    isSeller: user.isSeller,
    isAdmin: user.isAdmin,
  };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

  const refreshToken = jwt.sign(
    { id: user._id },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d" },
  );

  return { accessToken, refreshToken };
};

const generatePending2FAToken = (user) =>
  jwt.sign(
    { id: user._id, purpose: "2fa_pending" },
    process.env.JWT_SECRET,
    { expiresIn: "10m" },
  );

export const register = async (userData) => {
  const {
    email,
    phone,
    username,
    password,
    fullName,
    isSeller,
    language = "en",
    preferredCurrency = "ETB",
  } = userData;

  const cleanEmail = email ? email.toLowerCase().trim() : undefined;
  const cleanPhone = phone ? phone.replace(/[\s-]/g, "").trim() : undefined;
  const baseUsername =
    username ||
    (cleanEmail ? cleanEmail.split("@")[0] : `user_${Date.now().toString().slice(-6)}`);
  const cleanUsername = baseUsername.toLowerCase().replace(/[^a-z0-9_]/g, "_");

  const orConditions = [{ username: cleanUsername }];
  if (cleanEmail) orConditions.push({ email: cleanEmail });
  if (cleanPhone) orConditions.push({ phone: cleanPhone });

  const existingUser = await User.findOne({ $or: orConditions });
  if (existingUser) {
    const err = new Error("User already exists with this email, phone, or username");
    err.statusCode = 409;
    throw err;
  }

  const emailVerificationToken = cleanEmail
    ? crypto.randomBytes(24).toString("hex")
    : undefined;

  const user = await User.create({
    ...(cleanEmail && { email: cleanEmail }),
    ...(cleanPhone && { phone: cleanPhone }),
    username: cleanUsername,
    password,
    fullName: fullName.trim(),
    isSeller: Boolean(isSeller),
    roles: isSeller ? ["user", "seller"] : ["user"],
    language,
    preferredCurrency,
    emailVerificationToken,
  });

  if (user.isSeller) {
    user.sellerProfile = {
      shopName: `${fullName}'s Store`,
      storeName: `${fullName}'s Store`,
      verificationStatus: "pending",
    };
    await user.save();
  }

  const tokens = generateTokens(user);
  const userObj = user.toObject();
  delete userObj.password;

  if (user.email) {
    sendWelcomeEmail(user.email, user.fullName).catch((err) => {
      logger.warn("Welcome email skipped:", err.message);
    });
  }

  return { user: userObj, ...tokens };
};

export const login = async (identifier, password) => {
  const cleanId = identifier.trim();
  const normalizedPhone = cleanId.replace(/[\s-]/g, "");

  const user = await User.findOne({
    $or: [
      { email: cleanId.toLowerCase() },
      { phone: normalizedPhone },
      { username: cleanId.toLowerCase() },
    ],
  }).select("+password +adminSecurity.twoFactorCodeHash +adminSecurity.twoFactorExpire");

  if (!user) {
    const err = new Error("Invalid credentials");
    err.statusCode = 401;
    throw err;
  }

  if (!user.isActive || user.status === "suspended") {
    const err = new Error("Account is suspended or deactivated");
    err.statusCode = 403;
    throw err;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    const err = new Error("Invalid credentials");
    err.statusCode = 401;
    throw err;
  }

  // FR-49: Admin 2FA check if enabled
  if (user.isAdmin && user.adminSecurity?.twoFactorEnabled) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    user.adminSecurity.twoFactorCodeHash = crypto
      .createHash("sha256")
      .update(code)
      .digest("hex");
    user.adminSecurity.twoFactorExpire = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    if (user.email) {
      sendEmail({
        to: user.email,
        subject: "SabawyanShop Admin 2FA Code",
        html: `<p>Your SabawyanShop Admin verification code is: <strong>${code}</strong>. It expires in 10 minutes.</p>`,
      }).catch((err) => logger.warn("2FA email error:", err.message));
    }

    return {
      requires2FA: true,
      tempToken: generatePending2FAToken(user),
      ...(process.env.NODE_ENV !== "production" && { devCode: code }),
    };
  }

  user.lastActive = new Date();
  await user.save();

  const tokens = generateTokens(user);
  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.adminSecurity?.twoFactorCodeHash;

  return { user: userObj, ...tokens };
};

export const verifyAdmin2FA = async (tempToken, code) => {
  const decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
  if (decoded.purpose !== "2fa_pending") {
    const err = new Error("Invalid 2FA session token");
    err.statusCode = 401;
    throw err;
  }

  const user = await User.findById(decoded.id).select(
    "+adminSecurity.twoFactorCodeHash +adminSecurity.twoFactorExpire",
  );
  if (!user || !user.adminSecurity?.twoFactorCodeHash) {
    const err = new Error("No active 2FA challenge found");
    err.statusCode = 400;
    throw err;
  }

  if (user.adminSecurity.twoFactorExpire < new Date()) {
    const err = new Error("2FA code expired");
    err.statusCode = 401;
    throw err;
  }

  const hash = crypto.createHash("sha256").update(String(code)).digest("hex");
  if (hash !== user.adminSecurity.twoFactorCodeHash) {
    const err = new Error("Invalid 2FA code");
    err.statusCode = 401;
    throw err;
  }

  user.adminSecurity.twoFactorCodeHash = undefined;
  user.adminSecurity.twoFactorExpire = undefined;
  user.lastActive = new Date();
  await user.save();

  const tokens = generateTokens(user);
  const userObj = user.toObject();
  delete userObj.password;
  return { user: userObj, ...tokens };
};

export const sendPhoneOtp = async (phone) => {
  const normalizedPhone = phone.replace(/[\s-]/g, "").trim();
  const user = await User.findOne({ phone: normalizedPhone }).select(
    "+phoneOtpHash +phoneOtpExpire",
  );
  if (!user) {
    const err = new Error("No account found with this phone number");
    err.statusCode = 404;
    throw err;
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  user.phoneOtpHash = crypto.createHash("sha256").update(otp).digest("hex");
  user.phoneOtpExpire = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();

  // SMS gateway hook (simulated in dev)
  logger.info(`[SMS-OTP] To ${normalizedPhone}: ${otp}`);

  return {
    message: "OTP sent to phone",
    ...(process.env.NODE_ENV !== "production" && { devOtp: otp }),
  };
};

export const verifyPhoneOtp = async (phone, otp) => {
  const normalizedPhone = phone.replace(/[\s-]/g, "").trim();
  const user = await User.findOne({ phone: normalizedPhone }).select(
    "+phoneOtpHash +phoneOtpExpire",
  );
  if (!user || !user.phoneOtpHash) {
    const err = new Error("Invalid or missing OTP request");
    err.statusCode = 400;
    throw err;
  }

  if (user.phoneOtpExpire < new Date()) {
    const err = new Error("OTP has expired");
    err.statusCode = 400;
    throw err;
  }

  const hash = crypto.createHash("sha256").update(String(otp)).digest("hex");
  if (hash !== user.phoneOtpHash) {
    const err = new Error("Invalid OTP code");
    err.statusCode = 400;
    throw err;
  }

  user.phoneVerified = true;
  user.isVerified = true;
  user.phoneOtpHash = undefined;
  user.phoneOtpExpire = undefined;
  user.lastActive = new Date();
  await user.save();

  const tokens = generateTokens(user);
  const userObj = user.toObject();
  delete userObj.password;
  return { user: userObj, ...tokens };
};

export const refreshToken = async (token) => {
  const decoded = jwt.verify(
    token,
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
  );
  const user = await User.findById(decoded.id);
  if (!user || !user.isActive || user.status === "suspended") {
    const err = new Error("User not found or suspended");
    err.statusCode = 401;
    throw err;
  }
  return generateTokens(user);
};

export const forgotPassword = async (emailOrPhone) => {
  const clean = emailOrPhone.trim();
  const user = await User.findOne({
    $or: [{ email: clean.toLowerCase() }, { phone: clean.replace(/[\s-]/g, "") }],
  });
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");
  user.resetPasswordExpire = Date.now() + 3600000;
  await user.save();

  if (user.email) {
    const resetUrl = `${process.env.CLIENT_URL || ""}/reset-password/${resetToken}`;
    await sendEmail({
      to: user.email,
      subject: "Password Reset Request - SabawyanShop",
      html: `
        <h1>Reset Your Password</h1>
        <p>Click the link below to reset your password:</p>
        <a href="${resetUrl}">${resetUrl}</a>
        <p>This link expires in 1 hour.</p>
      `,
    }).catch((err) => logger.warn("Reset email skipped:", err.message));
  }

  return {
    message: "Password reset instructions sent",
    ...(process.env.NODE_ENV !== "production" && { devResetToken: resetToken }),
  };
};

export const resetPassword = async (token, newPassword) => {
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    const err = new Error("Invalid or expired reset token");
    err.statusCode = 400;
    throw err;
  }

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  return { message: "Password reset successfully" };
};
