import mongoose from "mongoose";

const collectionSchema = new mongoose.Schema(
  {
    title: {
      en: { type: String, required: true, trim: true },
      am: { type: String, trim: true, default: "" },
      om: { type: String, trim: true, default: "" },
      ti: { type: String, trim: true, default: "" },
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      en: { type: String, default: "" },
      am: { type: String, default: "" },
    },
    bannerImage: { type: String, default: "" },
    listings: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
    occasionSlug: { type: String, default: "" },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

collectionSchema.index({ slug: 1 });
collectionSchema.index({ isActive: 1, order: 1 });

const Collection = mongoose.model("Collection", collectionSchema);
export default Collection;
