import mongoose from "mongoose";

const feeLedgerEntrySchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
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
    refNumber: {
      type: String,
      default: "",
    },
    baseAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    feeRate: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    feeAmount: {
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
      enum: ["owed", "settled", "waived"],
      default: "owed",
    },
    dueDate: Date,
    settledAt: Date,
    settledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    settlementReference: {
      type: String,
      default: "",
    },
    note: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

feeLedgerEntrySchema.index({ seller: 1, status: 1, createdAt: -1 });
feeLedgerEntrySchema.index({ refType: 1, refId: 1 }, { unique: true });

const FeeLedgerEntry = mongoose.model("FeeLedgerEntry", feeLedgerEntrySchema);
export default FeeLedgerEntry;
