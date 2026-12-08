import mongoose from "mongoose";

const productionUpdateSchema = new mongoose.Schema(
  {
    customRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CustomRequest",
      required: true,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    stage: {
      type: String,
      enum: [
        "fabric_cut",
        "sewing",
        "finishing",
        "fitting",
        "alteration",
        "ready",
      ],
      required: true,
    },
    photos: [String],
    note: { type: String, default: "" },
    fittingAppointment: {
      type: {
        type: String,
        enum: ["in_person", "video", "photo"],
      },
      scheduledAt: Date,
      locationOrLink: String,
      alterationRequested: { type: Boolean, default: false },
      buyerNotes: String,
    },
  },
  { timestamps: true },
);

productionUpdateSchema.index({ customRequest: 1, createdAt: 1 });

const ProductionUpdate = mongoose.model("ProductionUpdate", productionUpdateSchema);
export default ProductionUpdate;
