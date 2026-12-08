import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import connectDB from "./src/config/database.js";
import { app, httpServer } from "./src/app.js";
import { seedCulturalCatalog } from "./src/services/seed.service.js";
import logger from "./src/utils/logger.js";

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  try {
    await connectDB();
    await seedCulturalCatalog();

    httpServer.listen(PORT, () => {
      logger.info(`SabawyanShop API running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
};

const gracefulShutdown = () => {
  logger.info("Received shutdown signal...");
  httpServer.close(async () => {
    try {
      await mongoose.connection.close();
      logger.info("MongoDB connection closed");
      process.exit(0);
    } catch (error) {
      logger.error("Error during shutdown:", error);
      process.exit(1);
    }
  });
};

process.on("SIGTERM", gracefulShutdown);
process.on("SIGINT", gracefulShutdown);

startServer();

export default app;
