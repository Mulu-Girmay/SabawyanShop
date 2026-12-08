import mongoose from "mongoose";

const measurementsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    unit: {
      type: String,
      enum: ["cm", "in"],
      default: "cm",
    },
    values: {
      chest: Number,
      waist: Number,
      hips: Number,
      shoulder: Number,
      sleeveLength: Number,
      garmentLength: Number,
      neck: Number,
      height: Number,
      inseam: Number,
      wrist: Number,
      notes: String,
    },
  },
  { timestamps: true },
);

measurementsSchema.index({ user: 1 });

const Measurements = mongoose.model("Measurements", measurementsSchema);
export default Measurements;
