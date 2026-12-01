import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import compression from "compression";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { connectDB, dbMode } from "./config/db.js";
import { notFound, errorHandler } from "./middleware/error.js";
import Product from "./models/Product.js";

import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import queryRoutes from "./routes/queryRoutes.js";

const app = express();
app.set("trust proxy", 1);

// Production HTTP headers (iframe-safe so live preview embedding works cleanly)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    frameguard: false,
  })
);

// Gzip/Deflate compression for fast catalog payloads
app.use(compression());

// Body & cookies
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// Strip MongoDB `$` operator keys from user input to prevent NoSQL injection
const sanitizeNoSql = (obj) => {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeNoSql);
  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete obj[key];
    } else {
      sanitizeNoSql(obj[key]);
    }
  }
  return obj;
};
app.use((req, _res, next) => {
  sanitizeNoSql(req.body);
  sanitizeNoSql(req.query);
  next();
});

const allowedOrigins = new Set(
  (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (
        allowedOrigins.has(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
        /^https:\/\/[a-z0-9-]+\.e2b\.app$/i.test(origin)
      ) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  })
);

// High-capacity global rate limit suitable for faceted catalog browsing
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Health & readiness probe
app.get("/api/health", async (_req, res) => {
  const productCount = await Product.estimatedDocumentCount().catch(() => 0);
  res.json({
    status: "ok",
    service: "shopzone-api",
    dbMode,
    products: productCount,
    uptimeSeconds: Math.round(process.uptime()),
    time: new Date(),
  });
});

// API Routes (no simulation / auto-order endpoint)
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/users", userRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/queries", queryRoutes);

// Errors
app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

if (process.env.NODE_ENV !== "test") {
  connectDB().then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`🚀 ShopZone API running on http://0.0.0.0:${PORT} (${dbMode} DB)`);
    });
  });
}

export default app;
