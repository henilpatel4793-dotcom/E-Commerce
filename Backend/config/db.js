import mongoose from "mongoose";
import { attachEmbeddedMongo } from "./embeddedMongo.js";
import { ensureCatalogSeeded } from "../utils/bootstrapCatalog.js";

export let dbMode = "disconnected";

const isConfiguredMongoUri = (uri) => {
  if (!uri || typeof uri !== "string") return false;
  const trimmed = uri.trim();
  if (!trimmed) return false;
  if (trimmed.includes("<user>") || trimmed.includes("<password>") || trimmed.includes("xxxxx")) {
    return false;
  }
  return trimmed.startsWith("mongodb://") || trimmed.startsWith("mongodb+srv://");
};

export const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (isConfiguredMongoUri(uri)) {
    try {
      const conn = await mongoose.connect(uri, {
        maxPoolSize: Number(process.env.MONGO_POOL_SIZE) || 50,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 6000,
        socketTimeoutMS: 45000,
      });
      dbMode = "mongodb";
      console.log(`✅ MongoDB connected: ${conn.connection.host}`);
      if (process.env.AUTO_SEED !== "false") {
        await ensureCatalogSeeded();
      }
      return;
    } catch (err) {
      if (process.env.NODE_ENV === "production" && process.env.ALLOW_EMBEDDED_FALLBACK !== "true") {
        console.error(`❌ MongoDB connection failed in production: ${err.message}`);
        process.exit(1);
      }
      console.warn(
        `⚠️ MongoDB unreachable (${err.message}) — switching to embedded local store for seamless operation.`
      );
    }
  } else {
    console.log("ℹ️ No external MONGO_URI configured — starting persistent embedded local store.");
  }

  attachEmbeddedMongo(mongoose, { persist: process.env.NODE_ENV !== "test" });
  dbMode = "embedded";
  await ensureCatalogSeeded();
};
