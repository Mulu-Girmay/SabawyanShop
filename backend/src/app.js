import express from "express";
import dotenv from "dotenv";
dotenv.config();
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import { createServer } from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import { errorHandler } from "./middleware/errorHandler.js";
import chatSocket from "./sockets/chat.socket.js";
import { setIO } from "./services/realtime.js";
import { getSetting } from "./services/settings.service.js";
import User from "./models/User.js";
import logger from "./utils/logger.js";

// Import routes
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import sellerRoutes from "./routes/seller.routes.js";
import {
  categoryRouter,
  cultureRouter,
  regionRouter,
  occasionRouter,
  collectionRouter,
  contentRouter,
} from "./routes/taxonomy.routes.js";
import productRoutes from "./routes/product.routes.js";
import cartRoutes from "./routes/cart.routes.js";
import orderRoutes from "./routes/order.routes.js";
import bookingRoutes from "./routes/booking.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import feeRoutes from "./routes/fee.routes.js";
import sellerContactRoutes from "./routes/sellerContact.routes.js";
import customRequestRoutes from "./routes/customRequest.routes.js";
import measurementsRoutes from "./routes/measurements.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import reviewRoutes from "./routes/review.routes.js";
import disputeRoutes from "./routes/dispute.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import adminRoutes from "./routes/admin.routes.js";

const app = express();
const httpServer = createServer(app);

const envOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

const ALLOWED_ORIGINS = [
  ...envOrigins,
  "https://sabawyan-shop.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
];

const VERCEL_PREVIEW_RE = /^https:\/\/sabawyan-shop(?:-[a-z0-9-]+)?\.vercel\.app$/i;

const corsOriginCheck = (origin, callback) => {
  if (!origin) return callback(null, true);
  const cleanOrigin = origin.replace(/\/$/, "");
  if (ALLOWED_ORIGINS.includes(cleanOrigin) || VERCEL_PREVIEW_RE.test(cleanOrigin)) {
    return callback(null, true);
  }
  return callback(null, false);
};

const corsOptions = {
  origin: corsOriginCheck,
  credentials: true,
  methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

// Socket.io setup
const io = new Server(httpServer, {
  cors: {
    origin: corsOriginCheck,
    credentials: true,
    methods: ["GET", "POST"],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

setIO(io);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(compression());
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "SabawyanShop API",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || "development",
  });
});

app.get("/", (req, res) => {
  res.json({
    message: "SabawyanShop Cultural Marketplace API",
    version: "1.0.0",
    endpoints: {
      health: "/health",
      api: "/api/v1",
    },
  });
});

// Maintenance mode check (FR-47)
app.use("/api/v1", async (req, res, next) => {
  if (
    mongoose.connection.readyState !== 1 ||
    req.path.startsWith("/auth") ||
    req.path.startsWith("/admin")
  ) {
    return next();
  }
  try {
    const maintenance = await getSetting("maintenanceMode");
    if (maintenance === true) {
      return res.status(503).json({
        success: false,
        error: "Platform is currently in maintenance mode",
      });
    }
  } catch {
    // Allow requests if settings lookup isn't ready
  }
  next();
});

// API Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/sellers", sellerRoutes);

app.use("/api/v1/categories", categoryRouter);
app.use("/api/v1/cultures", cultureRouter);
app.use("/api/v1/regions", regionRouter);
app.use("/api/v1/occasions", occasionRouter);
app.use("/api/v1/collections", collectionRouter);
app.use("/api/v1/content", contentRouter);

app.use("/api/v1/products", productRoutes);
app.use("/api/v1/listings", productRoutes);

app.use("/api/v1/cart", cartRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/bookings", bookingRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/fees", feeRoutes);

app.use("/api/v1/seller-contacts", sellerContactRoutes);
app.use("/api/v1/custom-requests", customRequestRoutes);
app.use("/api/v1/measurements", measurementsRoutes);

app.use("/api/v1/conversations", conversationRoutes);
app.use("/api/v1/chat", chatRoutes);
app.use("/api/v1/reviews", reviewRoutes);
app.use("/api/v1/disputes", disputeRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/admin", adminRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
  });
});

// Global error handler
app.use(errorHandler);

// Socket.io authentication & authorization
io.use(async (socket, next) => {
  const token =
    socket.handshake.auth?.token ||
    socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return next(new Error("Authentication required"));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.purpose === "2fa_pending") {
      return next(new Error("2FA verification pending"));
    }

    const user = await User.findById(decoded.id).select(
      "username isSeller isAdmin isActive status roles",
    );
    if (!user || !user.isActive || user.status === "suspended") {
      return next(new Error("User account inactive or suspended"));
    }

    socket.userId = user._id.toString();
    socket.username = user.username;
    socket.isSeller = Boolean(user.isSeller);
    socket.isAdmin = Boolean(user.isAdmin);
    next();
  } catch {
    next(new Error("Invalid token"));
  }
});

io.on("connection", (socket) => {
  logger.info(`Socket connected: ${socket.userId}`);
  socket.join(`user:${socket.userId}`);
  chatSocket(io, socket);
});

export { app, httpServer, io };
