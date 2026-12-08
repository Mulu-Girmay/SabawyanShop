import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    refType: {
      type: String,
      enum: ["order", "booking", "custom_request"],
      required: true,
    },
    refId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    milestone: {
      type: String,
      enum: ["full", "deposit", "balance", "extension"],
      default: "full",
    },
    payer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    payee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    method: {
      type: String,
      enum: ["cash", "bank_transfer", "telebirr", "remittance", "other"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "ETB",
    },
    status: {
      type: String,
      enum: ["pending", "marked_paid", "confirmed", "refunded"],
      default: "pending",
    },
    proofFiles: [String],
    buyerNote: { type: String, default: "" },
    sellerNote: { type: String, default: "" },
    provider: {
      type: String,
      enum: ["simulated", "telebirr", "chapa", "cbe_birr", "card"],
      default: "simulated",
    },
    providerRef: {
      type: String,
      default: null,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    markedPaidAt: Date,
    confirmedAt: Date,
    refundedAt: Date,
    refundNote: String,
  },
  { timestamps: true },
);

paymentSchema.index({ refType: 1, refId: 1 });
paymentSchema.index({ payer: 1, createdAt: -1 });
paymentSchema.index({ payee: 1, status: 1 });

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;
