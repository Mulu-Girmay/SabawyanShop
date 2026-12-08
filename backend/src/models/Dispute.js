import mongoose from "mongoose";

const disputeSchema = new mongoose.Schema(
  {
    disputeNumber: {
      type: String,
      unique: true,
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
    openedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    againstUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    category: {
      type: String,
      enum: [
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
      ],
      default: "other",
    },
    reason: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    evidence: [
      {
        submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        files: [String],
        note: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ["open", "under_review", "resolved", "closed"],
      default: "open",
    },
    resolution: {
      outcome: {
        type: String,
        enum: [
          "full_refund",
          "partial_refund",
          "deposit_returned",
          "deposit_kept",
          "partial_split",
          "no_action",
        ],
      },
      recommendedAmount: { type: Number, default: 0 },
      note: String,
      warningIssued: { type: Boolean, default: false },
      userSuspended: { type: Boolean, default: false },
      resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      resolvedAt: Date,
    },
  },
  { timestamps: true },
);

disputeSchema.index({ refType: 1, refId: 1 });
disputeSchema.index({ status: 1, createdAt: -1 });
disputeSchema.index({ openedBy: 1 });
disputeSchema.index({ againstUser: 1 });

const Dispute = mongoose.model("Dispute", disputeSchema);
export default Dispute;
