import mongoose from "mongoose";

const localizedSchema = {
  en: { type: String, required: true, trim: true },
  am: { type: String, trim: true, default: "" },
  om: { type: String, trim: true, default: "" },
  ti: { type: String, trim: true, default: "" },
};

const cultureSchema = new mongoose.Schema(
  {
    name: localizedSchema,
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const regionSchema = new mongoose.Schema(
  {
    name: localizedSchema,
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    country: { type: String, default: "Ethiopia" },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const occasionSchema = new mongoose.Schema(
  {
    name: localizedSchema,
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Culture = mongoose.model("Culture", cultureSchema);
export const Region = mongoose.model("Region", regionSchema);
export const Occasion = mongoose.model("Occasion", occasionSchema);
