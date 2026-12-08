import { body, param, query, validationResult } from "express-validator";

/**
 * Middleware that collects express-validator errors and returns a consistent 400 response.
 */
export const handleValidationErrors = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const details = result.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return res.status(400).json({
      success: false,
      error: details[0]?.message || "Validation failed",
      details,
    });
  }
  next();
};

/**
 * Middleware that validates req.body against a Joi schema.
 */
export const validateBody = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    allowUnknown: true,
    stripUnknown: false,
  });
  if (error) {
    return res.status(400).json({
      success: false,
      error: error.details[0].message,
      details: error.details.map((d) => ({
        field: d.path.join("."),
        message: d.message,
      })),
    });
  }
  req.body = value;
  next();
};

export const validateObjectIdParam = (paramName = "id") => [
  param(paramName).isMongoId().withMessage(`${paramName} must be a valid ID`),
  handleValidationErrors,
];

// ---- express-validator rule sets ----

export const authRegisterRules = [
  body("email").optional().isEmail().withMessage("Please enter a valid email").normalizeEmail(),
  body("phone")
    .optional()
    .matches(/^\+?[0-9\s-]{9,18}$/)
    .withMessage("Please enter a valid phone number"),
  body("username")
    .optional()
    .isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage("Username must be 3-30 characters (letters, numbers, underscore)"),
  body("password")
    .isString()
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  body("fullName")
    .isString()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage("Full name must be between 2 and 80 characters"),
  body().custom((value) => {
    if (!value?.email && !value?.phone) {
      throw new Error("Either email or phone number is required");
    }
    return true;
  }),
  handleValidationErrors,
];

export const authLoginRules = [
  body("password").notEmpty().withMessage("Password is required"),
  body().custom((value) => {
    if (!value?.identifier && !value?.email && !value?.phone) {
      throw new Error("Email or phone number is required");
    }
    return true;
  }),
  handleValidationErrors,
];

export const otpSendRules = [
  body("phone")
    .matches(/^\+?[0-9\s-]{9,18}$/)
    .withMessage("Valid phone number is required"),
  handleValidationErrors,
];

export const otpVerifyRules = [
  body("phone")
    .matches(/^\+?[0-9\s-]{9,18}$/)
    .withMessage("Valid phone number is required"),
  body("otp")
    .isLength({ min: 4, max: 10 })
    .withMessage("OTP code is required"),
  handleValidationErrors,
];

export const cartAddRules = [
  body("productId").isMongoId().withMessage("Valid productId is required"),
  body("variantId").optional({ nullable: true }).isMongoId().withMessage("Invalid variantId"),
  body("quantity").optional().isInt({ min: 1 }).withMessage("Quantity must be at least 1"),
  handleValidationErrors,
];

export const cartUpdateRules = [
  param("productId").isMongoId().withMessage("Valid productId is required"),
  body("quantity").isInt({ min: 1 }).withMessage("Quantity must be at least 1"),
  handleValidationErrors,
];

export const orderCreateRules = [
  body("items").optional().isArray().withMessage("items must be an array"),
  body("items.*.productId").optional().isMongoId().withMessage("Invalid productId in items"),
  body("items.*.quantity").optional().isInt({ min: 1 }).withMessage("Item quantity must be >= 1"),
  body("paymentMethod")
    .optional()
    .isIn(["cash", "bank_transfer", "telebirr", "remittance", "other", "card", "paypal", "wallet"])
    .withMessage("Unsupported paymentMethod"),
  body("deliveryType")
    .optional()
    .isIn(["delivery", "pickup", "meetup"])
    .withMessage("Invalid deliveryType"),
  handleValidationErrors,
];

export const bookingCreateRules = [
  body("listingId").isMongoId().withMessage("Valid listingId is required"),
  body("variantId").optional({ nullable: true }).isMongoId().withMessage("Invalid variantId"),
  body("startDate").isISO8601().withMessage("Valid startDate is required"),
  body("endDate").isISO8601().withMessage("Valid endDate is required"),
  body("paymentMethod")
    .optional()
    .isIn(["cash", "bank_transfer", "telebirr", "remittance", "other"])
    .withMessage("Invalid paymentMethod"),
  handleValidationErrors,
];

export const paymentMarkPaidRules = [
  param("id").isMongoId().withMessage("Invalid payment ID"),
  body("proofFiles").optional().isArray().withMessage("proofFiles must be an array"),
  body("buyerNote").optional().isString().isLength({ max: 1000 }),
  handleValidationErrors,
];

export const sellerApplyRules = [
  body("shopName")
    .isString()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage("shopName must be 2-120 characters"),
  body().custom((value) => {
    if (!value?.faydaId && !value?.nationalId) {
      throw new Error("Fayda ID or National ID is required for seller verification");
    }
    return true;
  }),
  handleValidationErrors,
];

export const customRequestRules = [
  body("sellerId").isMongoId().withMessage("Valid sellerId is required"),
  body("brief.garmentType")
    .isString()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage("brief.garmentType is required"),
  handleValidationErrors,
];

export const reviewCreateRules = [
  body("targetType").isIn(["listing", "seller", "renter"]).withMessage("Invalid targetType"),
  body("targetId").isMongoId().withMessage("Valid targetId is required"),
  body("refType").isIn(["order", "booking", "custom_request"]).withMessage("Invalid refType"),
  body("refId").isMongoId().withMessage("Valid refId is required"),
  body("ratings.overall")
    .isFloat({ min: 1, max: 5 })
    .withMessage("ratings.overall must be between 1 and 5"),
  handleValidationErrors,
];

export const disputeOpenRules = [
  body("refType").isIn(["order", "booking", "custom_request"]).withMessage("Invalid refType"),
  body("refId").isMongoId().withMessage("Valid refId is required"),
  body("reason")
    .isString()
    .trim()
    .isLength({ min: 5, max: 2000 })
    .withMessage("reason must be 5-2000 characters"),
  handleValidationErrors,
];

export const measurementCreateRules = [
  body("label").isString().trim().isLength({ min: 1, max: 80 }).withMessage("label is required"),
  body("unit").optional().isIn(["cm", "in"]).withMessage("unit must be cm or in"),
  handleValidationErrors,
];

export const chatMessageRules = [
  param("conversationId").isMongoId().withMessage("Valid conversationId is required"),
  body("type")
    .optional()
    .isIn(["text", "image", "file", "voice", "card", "product", "order"])
    .withMessage("Invalid message type"),
  body("attachments").optional().isArray().withMessage("attachments must be an array"),
  handleValidationErrors,
];

export const paginationQueryRules = [
  query("page").optional().isInt({ min: 1 }).withMessage("page must be >= 1"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be 1-100"),
  handleValidationErrors,
];
