import Joi from "joi";

const objectIdPattern = /^[a-fA-F0-9]{24}$/;
const phonePattern = /^\+?[0-9\s-]{9,18}$/;

export const registrationSchema = Joi.object({
  email: Joi.string().email().lowercase().trim(),
  phone: Joi.string().pattern(phonePattern).trim(),
  username: Joi.string()
    .min(3)
    .max(30)
    .pattern(/^[a-zA-Z0-9_]+$/),
  password: Joi.string().min(6).max(128).required(),
  fullName: Joi.string().min(2).max(80).trim().required(),
  isSeller: Joi.boolean(),
  language: Joi.string().valid("en", "am", "om", "ti"),
  preferredCurrency: Joi.string().valid("ETB", "USD", "EUR", "GBP"),
}).or("email", "phone");

export const loginSchema = Joi.object({
  identifier: Joi.string().trim(),
  email: Joi.string().email().trim(),
  phone: Joi.string().pattern(phonePattern).trim(),
  password: Joi.string().required(),
}).or("identifier", "email", "phone");

export const productSchema = Joi.object({
  title: Joi.string().max(200).trim().required(),
  titleAm: Joi.string().max(200).allow(""),
  description: Joi.string().max(5000).required(),
  descriptionAm: Joi.string().max(5000).allow(""),
  story: Joi.string().max(8000).allow(""),
  authenticityStatement: Joi.string().max(2000).allow(""),
  careInstructions: Joi.string().max(2000).allow(""),
  mode: Joi.string().valid("sale", "rent", "both").default("sale"),
  price: Joi.when("mode", {
    is: Joi.valid("sale", "both"),
    then: Joi.number().min(0).required(),
    otherwise: Joi.number().min(0).default(0),
  }),
  discountPrice: Joi.number().min(0),
  quantity: Joi.number().integer().min(0).default(1),
  category: Joi.string().trim(),
  categoryId: Joi.string().pattern(objectIdPattern).allow(null),
  subCategory: Joi.string().trim().allow(""),
  cultures: Joi.array().items(Joi.string()),
  regions: Joi.array().items(Joi.string()),
  occasions: Joi.array().items(Joi.string()),
  genderAgeGroup: Joi.string().valid(
    "women",
    "men",
    "unisex",
    "girls",
    "boys",
    "children",
    "all",
  ),
  condition: Joi.string().valid("new", "like_new", "good", "fair"),
  material: Joi.string().allow(""),
  handmade: Joi.boolean(),
  itemAgeYears: Joi.number().min(0),
  restricted: Joi.boolean(),
  replacementValue: Joi.number().min(0),
  images: Joi.array().items(Joi.string()),
  conditionPhotos: Joi.array().items(Joi.string()),
  rentalTerms: Joi.when("mode", {
    is: Joi.valid("rent", "both"),
    then: Joi.object({
      dailyRate: Joi.number().positive().required(),
      weeklyRate: Joi.number().min(0),
      deposit: Joi.number().min(0).required(),
      lateFeePerDay: Joi.number().min(0),
      cleaningFee: Joi.number().min(0),
      minDays: Joi.number().integer().min(1),
      maxDays: Joi.number().integer().min(1),
      bufferDays: Joi.number().integer().min(0),
      bookingMode: Joi.string().valid("instant", "request"),
      approvalTimeoutHours: Joi.number().integer().min(1),
      cancellationPolicy: Joi.string().valid("flexible", "moderate", "strict"),
      rentToBuyEnabled: Joi.boolean(),
      rentToBuyCreditPercent: Joi.number().min(0).max(100),
    }).required(),
    otherwise: Joi.object().unknown(true),
  }),
})
  .unknown(true)
  .custom((value, helpers) => {
    if (value.mode === "rent" || value.mode === "both") {
      const hasCondition =
        Array.isArray(value.conditionPhotos) && value.conditionPhotos.length > 0;
      const hasImages = Array.isArray(value.images) && value.images.length > 0;
      if (!hasCondition && !hasImages) {
        return helpers.message(
          "Rent listings require condition photos or listing images",
        );
      }
    }
    return value;
  });

export const orderSchema = Joi.object({
  items: Joi.array().items(
    Joi.object({
      productId: Joi.string().pattern(objectIdPattern).required(),
      variantId: Joi.string().pattern(objectIdPattern).allow(null),
      quantity: Joi.number().integer().min(1).required(),
    }),
  ),
  shippingAddress: Joi.object().unknown(true),
  paymentMethod: Joi.string()
    .valid(
      "cash",
      "bank_transfer",
      "telebirr",
      "remittance",
      "other",
      "card",
      "paypal",
      "wallet",
    )
    .default("cash"),
  deliveryType: Joi.string().valid("delivery", "pickup", "meetup").default("delivery"),
  deliveryArea: Joi.string().allow(""),
  notes: Joi.string().max(1000).allow(""),
  idempotencyKey: Joi.string().max(120),
}).unknown(true);

export const bookingSchema = Joi.object({
  listingId: Joi.string().pattern(objectIdPattern).required(),
  variantId: Joi.string().pattern(objectIdPattern).allow(null),
  startDate: Joi.date().required(),
  endDate: Joi.date().min(Joi.ref("startDate")).required(),
  deliveryType: Joi.string().valid("pickup", "delivery", "meetup").default("pickup"),
  deliveryArea: Joi.string().allow(""),
  deliveryAddress: Joi.object().unknown(true).allow(null),
  paymentMethod: Joi.string()
    .valid("cash", "bank_transfer", "telebirr", "remittance", "other")
    .default("cash"),
  idempotencyKey: Joi.string().max(120),
}).unknown(true);

export const paymentRecordSchema = Joi.object({
  refType: Joi.string().valid("order", "booking", "custom_request").required(),
  refId: Joi.string().pattern(objectIdPattern).required(),
  milestone: Joi.string().valid("full", "deposit", "balance", "extension"),
  method: Joi.string()
    .valid("cash", "bank_transfer", "telebirr", "remittance", "other")
    .required(),
  amount: Joi.number().min(0).required(),
  idempotencyKey: Joi.string().max(120),
  provider: Joi.string().valid("simulated", "telebirr", "chapa", "cbe_birr", "card"),
}).unknown(true);

export const sellerApplySchema = Joi.object({
  shopName: Joi.string().min(2).max(120).trim().required(),
  description: Joi.string().max(2000).allow(""),
  applicantType: Joi.string().valid("individual", "business"),
  faydaId: Joi.string().trim(),
  nationalId: Joi.string().trim(),
  tradeLicenseNumber: Joi.string().trim().allow(""),
  documentUrls: Joi.array().items(Joi.string()),
  acceptedPaymentMethods: Joi.array().items(Joi.object().unknown(true)),
  samplePhotos: Joi.array().items(Joi.string()),
  cultures: Joi.array().items(Joi.string()),
  specialty: Joi.string().allow(""),
})
  .or("faydaId", "nationalId")
  .unknown(true);

export const customRequestSchema = Joi.object({
  sellerId: Joi.string().pattern(objectIdPattern).required(),
  sourceListingId: Joi.string().pattern(objectIdPattern).allow(null),
  brief: Joi.object({
    garmentType: Joi.string().min(2).max(120).required(),
    cultureOrStyle: Joi.string().allow(""),
    referenceImages: Joi.array().items(Joi.string()),
    fabricPreferences: Joi.string().allow(""),
    colorPreferences: Joi.string().allow(""),
    occasion: Joi.string().allow(""),
    eventDate: Joi.date(),
    budgetRange: Joi.object({
      min: Joi.number().min(0),
      max: Joi.number().min(0),
      currency: Joi.string(),
    }),
    notes: Joi.string().max(3000).allow(""),
  }).required(),
  measurementsId: Joi.string().pattern(objectIdPattern).allow(null),
  measurementsSnapshot: Joi.object().unknown(true).allow(null),
  inPersonMeasurement: Joi.boolean(),
}).unknown(true);

export const quoteSchema = Joi.object({
  lineItems: Joi.array()
    .min(1)
    .items(
      Joi.object({
        label: Joi.string().required(),
        category: Joi.string().valid(
          "design",
          "fabric",
          "tailoring",
          "delivery",
          "platform_fee",
          "other",
        ),
        amount: Joi.number().min(0).required(),
      }),
    )
    .required(),
  depositPercentage: Joi.number().min(0).max(100).default(40),
  estimatedCompletion: Joi.date(),
  validUntil: Joi.date(),
  isAmendment: Joi.boolean(),
  amendmentReason: Joi.string().allow(""),
}).unknown(true);

export const reviewSchema = Joi.object({
  targetType: Joi.string().valid("listing", "seller", "renter").required(),
  targetId: Joi.string().pattern(objectIdPattern).required(),
  refType: Joi.string().valid("order", "booking", "custom_request").required(),
  refId: Joi.string().pattern(objectIdPattern).required(),
  ratings: Joi.object({
    overall: Joi.number().min(1).max(5).required(),
    item: Joi.number().min(1).max(5),
    seller: Joi.number().min(1).max(5),
    conditionAccuracy: Joi.number().min(1).max(5),
    designQuality: Joi.number().min(1).max(5),
    fit: Joi.number().min(1).max(5),
    communication: Joi.number().min(1).max(5),
    reliability: Joi.number().min(1).max(5),
  }).required(),
  text: Joi.string().max(2000).allow(""),
  photos: Joi.array().items(Joi.string()),
  designerMention: Joi.string().allow(""),
  tailorMention: Joi.string().allow(""),
}).unknown(true);

export const disputeSchema = Joi.object({
  refType: Joi.string().valid("order", "booking", "custom_request").required(),
  refId: Joi.string().pattern(objectIdPattern).required(),
  category: Joi.string().valid(
    "damage",
    "late_return",
    "unreturned",
    "not_received",
    "wrong_item",
    "poor_fit",
    "wrong_fabric",
    "missed_deadline",
    "deposit",
    "other",
  ),
  reason: Joi.string().min(5).max(2000).required(),
  evidenceFiles: Joi.array().items(Joi.string()),
  note: Joi.string().max(1000).allow(""),
}).unknown(true);

export const groupBuySchema = Joi.object({
  productId: Joi.string().required(),
  targetQuantity: Joi.number().integer().min(2).required(),
  expiresAt: Joi.date().greater("now").required(),
});

export const validateRegistration = (data) =>
  registrationSchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validateLogin = (data) =>
  loginSchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validateProduct = (data) =>
  productSchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validateOrder = (data) =>
  orderSchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validateBooking = (data) =>
  bookingSchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validatePaymentRecord = (data) =>
  paymentRecordSchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validateSellerApplication = (data) =>
  sellerApplySchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validateCustomRequest = (data) =>
  customRequestSchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validateQuote = (data) =>
  quoteSchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validateReview = (data) =>
  reviewSchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validateDispute = (data) =>
  disputeSchema.validate(data, { abortEarly: false, allowUnknown: true });

export const validateGroupBuy = (data) =>
  groupBuySchema.validate(data, { abortEarly: false });

export const sanitizeText = (value, maxLength = 2000) => {
  if (typeof value !== "string") return "";
  return value
    .replace(/[<>]/g, (c) => (c === "<" ? "&lt;" : "&gt;"))
    .trim()
    .slice(0, maxLength);
};
