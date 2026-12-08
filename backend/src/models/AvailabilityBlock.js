import mongoose from "mongoose";

const availabilityBlockSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      enum: ["booking", "seller_block", "vacation", "buffer"],
      required: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    note: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

availabilityBlockSchema.index({ listing: 1, variantId: 1, startDate: 1, endDate: 1 });
availabilityBlockSchema.index({ bookingId: 1 });

const AvailabilityBlock = mongoose.model("AvailabilityBlock", availabilityBlockSchema);
export default AvailabilityBlock;
