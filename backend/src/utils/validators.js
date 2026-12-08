/**
 * Lightweight zero-dependency validation helpers compatible with { error } return shape.
 */

const isEmail = (v) =>
  typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

const isPhone = (v) =>
  typeof v === "string" && /^\+?[0-9]{9,15}$/.test(v.replace(/[\s-]/g, ""));

const fail = (message) => ({ error: { details: [{ message }] } });
const ok = () => ({ error: null });

export const validateRegistration = (data = {}) => {
  const { email, phone, username, password, fullName } = data;
  if (!email && !phone) {
    return fail("Either email or phone number is required");
  }
  if (email && !isEmail(email)) {
    return fail("Please enter a valid email address");
  }
  if (phone && !isPhone(phone)) {
    return fail("Please enter a valid phone number");
  }
  if (
    username &&
    (typeof username !== "string" ||
      username.length < 3 ||
      username.length > 30 ||
      !/^[a-zA-Z0-9_]+$/.test(username))
  ) {
    return fail(
      "Username must be 3-30 characters and contain only letters, numbers, and underscores",
    );
  }
  if (!password || typeof password !== "string" || password.length < 6) {
    return fail("Password must be at least 6 characters");
  }
  if (
    !fullName ||
    typeof fullName !== "string" ||
    fullName.trim().length < 2 ||
    fullName.trim().length > 80
  ) {
    return fail("Full name must be between 2 and 80 characters");
  }
  return ok();
};

export const validateLogin = (data = {}) => {
  const { email, phone, identifier, password } = data;
  const loginId = identifier || email || phone;
  if (!loginId || typeof loginId !== "string") {
    return fail("Email or phone number is required");
  }
  if (!password || typeof password !== "string") {
    return fail("Password is required");
  }
  return ok();
};

export const validateProduct = (data = {}) => {
  if (!data.title || typeof data.title !== "string" || data.title.length > 200) {
    return fail("Title is required and must be at most 200 characters");
  }
  if (
    !data.description ||
    typeof data.description !== "string" ||
    data.description.length > 5000
  ) {
    return fail("Description is required and must be at most 5000 characters");
  }
  const mode = data.mode || "sale";
  if (!["sale", "rent", "both"].includes(mode)) {
    return fail("Listing mode must be sale, rent, or both");
  }
  if (mode === "sale" || mode === "both") {
    if (data.price === undefined || Number(data.price) < 0) {
      return fail("Valid sale price is required for sale listings");
    }
  }
  if (mode === "rent" || mode === "both") {
    const terms = data.rentalTerms || {};
    if (
      terms.deposit === undefined ||
      Number(terms.deposit) < 0 ||
      terms.dailyRate === undefined ||
      Number(terms.dailyRate) <= 0
    ) {
      return fail(
        "Rent listings require rentalTerms.dailyRate (> 0) and rentalTerms.deposit (>= 0)",
      );
    }
    if (
      !Array.isArray(data.conditionPhotos) ||
      data.conditionPhotos.length === 0
    ) {
      if (!Array.isArray(data.images) || data.images.length === 0) {
        return fail("Rent listings require condition photos or listing images");
      }
    }
  }
  return ok();
};

export const validateGroupBuy = (data = {}) => {
  if (!data.productId) return fail("productId is required");
  if (!data.targetQuantity || Number(data.targetQuantity) < 2) {
    return fail("targetQuantity must be at least 2");
  }
  if (!data.expiresAt || new Date(data.expiresAt) <= new Date()) {
    return fail("expiresAt must be a future date");
  }
  return ok();
};

export const sanitizeText = (value, maxLength = 2000) => {
  if (typeof value !== "string") return "";
  return value.replace(/[<>]/g, (c) => (c === "<" ? "&lt;" : "&gt;")).trim().slice(0, maxLength);
};
