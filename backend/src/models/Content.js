import mongoose from "mongoose";

const contentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["banner", "story", "faq", "policy", "terms"],
      required: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    title: {
      en: { type: String, required: true, trim: true },
      am: { type: String, default: "" },
      om: { type: String, default: "" },
      ti: { type: String, default: "" },
    },
    body: {
      en: { type: String, default: "" },
      am: { type: String, default: "" },
      om: { type: String, default: "" },
      ti: { type: String, default: "" },
    },
    image: { type: String, default: "" },
    linkUrl: { type: String, default: "" },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

contentSchema.index({ type: 1, isPublished: 1, order: 1 });

const Content = mongoose.model("Content", contentSchema);
export default Content;
