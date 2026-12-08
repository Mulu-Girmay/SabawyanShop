import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    targetType: {
      type: String,
      enum: ["listing", "seller", "renter"],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    refType: {
      type: String,
      enum: ["order", "booking", "custom_request"],
      required: true,
    },
    refId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    ratings: {
      overall: { type: Number, required: true, min: 1, max: 5 },
      item: { type: Number, min: 1, max: 5 },
      seller: { type: Number, min: 1, max: 5 },
      conditionAccuracy: { type: Number, min: 1, max: 5 },
      designQuality: { type: Number, min: 1, max: 5 },
      fit: { type: Number, min: 1, max: 5 },
      communication: { type: Number, min: 1, max: 5 },
      reliability: { type: Number, min: 1, max: 5 },
    },
    text: {
      type: String,
      maxlength: 2000,
      default: "",
    },
    photos: [String],
    designerMention: { type: String, default: "" },
    tailorMention: { type: String, default: "" },
    sellerReply: {
      text: { type: String, maxlength: 1500 },
      repliedAt: Date,
    },
    verified: {
      type: Boolean,
      default: true,
    },
    isRemoved: {
      type: Boolean,
      default: false,
    },
    moderationNote: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

reviewSchema.index({ targetType: 1, targetId: 1, isRemoved: 1 });
reviewSchema.index({ author: 1, targetType: 1, refType: 1, refId: 1 }, { unique: true });

const Review = mongoose.model("Review", reviewSchema);
export default Review;
