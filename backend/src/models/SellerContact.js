import mongoose from "mongoose";

/**
 * Seller's private designer & tailor contacts (FR-73, BR-15).
 * They have NO platform accounts and are contacted only by the seller outside the platform.
 */
const sellerContactSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    role: {
      type: String,
      enum: ["designer", "tailor"],
      required: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      default: "",
    },
    specialty: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      maxlength: 1000,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

sellerContactSchema.index({ seller: 1, role: 1 });

const SellerContact = mongoose.model("SellerContact", sellerContactSchema);
export default SellerContact;
