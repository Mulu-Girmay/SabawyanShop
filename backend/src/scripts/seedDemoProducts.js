import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import connectDB from "../config/database.js";
import { seedCulturalCatalog } from "../services/seed.service.js";
import { seedDemoCatalogData } from "../services/demoSeed.service.js";

const run = async () => {
  await connectDB();
  await seedCulturalCatalog();
  const result = await seedDemoCatalogData({ forceUpsert: true });
  console.log("Demo seed completed:", result);
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error("Demo seed failed:", err);
  process.exit(1);
});
