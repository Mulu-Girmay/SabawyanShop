import mongoose from "mongoose";

const localizedTextSchema = new mongoose.Schema(
  {
    en: { type: String, required: true, trim: true },
    am: { type: String, trim: true, default: "" },
    om: { type: String, trim: true, default: "" },
    ti: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const attributeTemplateSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: localizedTextSchema,
    type: {
      type: String,
      enum: ["text", "number", "select", "multiselect", "boolean"],
      default: "text",
    },
    options: [String],
    required: { type: Boolean, default: false },
  },
  { _id: false },
);

const categorySchema = new mongoose.Schema(
  {
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    name: {
      type: localizedTextSchema,
      required: true,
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
      om: { type: String, default: "" },
      ti: { type: String, default: "" },
    },
    icon: { type: String, default: "" },
    order: { type: Number, default: 0 },
    restricted: { type: Boolean, default: false },
    attributeTemplate: [attributeTemplateSchema],
    commissionRate: { type: Number, min: 0, max: 1, default: null },
    cancellationPolicy: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

categorySchema.index({ parentId: 1, order: 1 });
categorySchema.index({ slug: 1 });

const Category = mongoose.model("Category", categorySchema);
export default Category;
