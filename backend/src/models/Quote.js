import mongoose from "mongoose";

const quoteLineItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    category: {
      type: String,
      enum: ["design", "fabric", "tailoring", "delivery", "platform_fee", "other"],
      default: "other",
    },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const quoteSchema = new mongoose.Schema(
  {
    customRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CustomRequest",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    version: {
      type: Number,
      default: 1,
    },
    isAmendment: {
      type: Boolean,
      default: false,
    },
    amendmentReason: {
      type: String,
      default: "",
    },
    lineItems: {
      type: [quoteLineItemSchema],
      required: true,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    depositPercentage: {
      type: Number,
      default: 40,
      min: 0,
      max: 100,
    },
    depositAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    balanceAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "ETB",
    },
    estimatedCompletion: {
      type: Date,
      required: true,
    },
    validUntil: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["sent", "accepted", "declined", "superseded", "expired"],
      default: "sent",
    },
    respondedAt: Date,
  },
  { timestamps: true },
);

quoteSchema.index({ customRequest: 1, version: -1 });

const Quote = mongoose.model("Quote", quoteSchema);
export default Quote;
