import mongoose from "mongoose";

const designRevisionSchema = new mongoose.Schema(
  {
    customRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CustomRequest",
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    files: {
      type: [String],
      required: true,
    },
    round: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "changes_requested"],
      default: "pending",
    },
    sellerNote: { type: String, default: "" },
    comment: { type: String, default: "" },
    approvedAt: Date,
    reviewedAt: Date,
  },
  { timestamps: true },
);

designRevisionSchema.index({ customRequest: 1, round: 1 });

const DesignRevision = mongoose.model("DesignRevision", designRevisionSchema);
export default DesignRevision;
