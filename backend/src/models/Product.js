import mongoose from "mongoose";
import { buildSearchKeywords } from "../utils/search.js";

const variantSchema = new mongoose.Schema(
  {
    size: { type: String, trim: true },
    color: { type: String, trim: true },
    sku: { type: String, trim: true },
    stock: { type: Number, min: 0, default: 1 },
    salePrice: { type: Number, min: 0 },
    rentalPricePerDay: { type: Number, min: 0 },
    measurements: {
      chest: Number,
      waist: Number,
      hips: Number,
      length: Number,
      unit: { type: String, enum: ["cm", "in"], default: "cm" },
    },
  },
  { _id: true },
);

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    titleAm: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    description: {
      type: String,
      required: true,
      maxlength: 5000,
    },
    descriptionAm: {
      type: String,
      maxlength: 5000,
      default: "",
    },
    story: {
      type: String,
      maxlength: 8000,
      default: "",
    },
    authenticityStatement: {
      type: String,
      maxlength: 2000,
      default: "",
    },
    careInstructions: {
      type: String,
      maxlength: 2000,
      default: "",
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    discountPrice: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      default: "ETB",
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
    },
    category: {
      type: String,
      default: "Other",
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    subCategory: {
      type: String,
      trim: true,
    },
    cultures: [{ type: String, trim: true }],
    regions: [{ type: String, trim: true }],
    occasions: [{ type: String, trim: true }],
    genderAgeGroup: {
      type: String,
      enum: ["women", "men", "unisex", "girls", "boys", "children", "all"],
      default: "unisex",
    },
    size: { type: String, trim: true },
    material: { type: String, trim: true },
    handmade: { type: Boolean, default: true },
    itemAgeYears: { type: Number, min: 0, default: 0 },
    mode: {
      type: String,
      enum: ["sale", "rent", "both"],
      default: "sale",
    },
    condition: {
      type: String,
      enum: ["new", "like_new", "good", "fair"],
      default: "new",
    },
    restricted: {
      type: Boolean,
      default: false,
    },
    heritageExportBlocked: {
      type: Boolean,
      default: false,
    },
    replacementValue: {
      type: Number,
      min: 0,
      default: 0,
    },
    variants: [variantSchema],
    rentalTerms: {
      dailyRate: { type: Number, min: 0, default: 0 },
      weeklyRate: { type: Number, min: 0, default: 0 },
      deposit: { type: Number, min: 0, default: 0 },
      lateFeePerDay: { type: Number, min: 0, default: 0 },
      cleaningFee: { type: Number, min: 0, default: 0 },
      minDays: { type: Number, min: 1, default: 1 },
      maxDays: { type: Number, min: 1, default: 30 },
      bufferDays: { type: Number, min: 0, default: 1 },
      bookingMode: {
        type: String,
        enum: ["instant", "request"],
        default: "request",
      },
      approvalTimeoutHours: { type: Number, min: 1, default: 24 },
      cancellationPolicy: {
        type: String,
        enum: ["flexible", "moderate", "strict"],
        default: "moderate",
      },
      rentToBuyEnabled: { type: Boolean, default: false },
      rentToBuyCreditPercent: { type: Number, min: 0, max: 100, default: 50 },
    },
    images: [
      {
        type: String,
        required: true,
      },
    ],
    conditionPhotos: [String],
    videos: [String],
    deliveryOptions: {
      pickupAvailable: { type: Boolean, default: true },
      localDelivery: {
        enabled: { type: Boolean, default: true },
        areas: [
          {
            name: String,
            fee: { type: Number, min: 0, default: 0 },
            estimatedDays: { type: Number, min: 0, default: 2 },
          },
        ],
      },
      internationalShipping: {
        enabled: { type: Boolean, default: false },
        blockedByAdmin: { type: Boolean, default: false },
        fee: { type: Number, min: 0, default: 0 },
        estimatedDays: { type: Number, min: 1, default: 10 },
      },
    },
    acceptedPaymentMethods: {
      type: [String],
      enum: ["cash", "bank_transfer", "telebirr", "remittance", "other"],
      default: ["cash", "bank_transfer", "telebirr"],
    },
    customDesignEligible: {
      type: Boolean,
      default: false,
    },
    moderationStatus: {
      type: String,
      enum: ["pending_review", "approved", "rejected", "removed"],
      default: "approved",
    },
    moderationNote: { type: String, default: "" },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    moderatedAt: Date,
    isFeatured: { type: Boolean, default: false },
    isActive: {
      type: Boolean,
      default: true,
    },
    isGroupBuyable: {
      type: Boolean,
      default: false,
    },
    groupBuySettings: {
      minQuantity: Number,
      discountPercentage: Number,
      tieredPricing: [
        {
          quantity: Number,
          price: Number,
        },
      ],
    },
    viewCount: {
      type: Number,
      default: 0,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 0,
    },
    conditionRatingAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tags: [String],
    searchKeywords: [String],
    specifications: [
      {
        key: String,
        value: String,
      },
    ],
    shipping: {
      weight: Number,
      dimensions: {
        length: Number,
        width: Number,
        height: Number,
      },
      cost: Number,
      freeShipping: { type: Boolean, default: false },
    },
    returnPolicy: {
      type: String,
      default: "Category-specific cultural marketplace return policy",
    },
  },
  {
    timestamps: true,
  },
);

productSchema.pre("save", function () {
  this.searchKeywords = buildSearchKeywords([
    this.title,
    this.titleAm,
    this.description,
    this.descriptionAm,
    this.category,
    this.subCategory,
    ...(this.cultures || []),
    ...(this.regions || []),
    ...(this.occasions || []),
    ...(this.tags || []),
  ]);
});

// Text index for bilingual & transliteration search
productSchema.index({
  title: "text",
  titleAm: "text",
  description: "text",
  descriptionAm: "text",
  category: "text",
  tags: "text",
  searchKeywords: "text",
});

// Indexes for filtering
productSchema.index({ category: 1 });
productSchema.index({ categoryId: 1 });
productSchema.index({ mode: 1, moderationStatus: 1, isActive: 1 });
productSchema.index({ cultures: 1 });
productSchema.index({ regions: 1 });
productSchema.index({ occasions: 1 });
productSchema.index({ condition: 1 });
productSchema.index({ price: 1 });
productSchema.index({ "rentalTerms.dailyRate": 1 });
productSchema.index({ rating: -1 });
productSchema.index({ seller: 1 });
productSchema.index({ isFeatured: 1 });

productSchema.virtual("discountPercentage").get(function () {
  if (!this.discountPrice || !this.price) return 0;
  return (((this.price - this.discountPrice) / this.price) * 100).toFixed(0);
});

productSchema.virtual("inStock").get(function () {
  if (this.variants && this.variants.length > 0) {
    return this.variants.some((v) => v.stock > 0);
  }
  return this.quantity > 0;
});

productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

const Product = mongoose.model("Product", productSchema);

export default Product;
