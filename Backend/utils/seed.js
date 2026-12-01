import "dotenv/config";
import mongoose from "mongoose";
import { connectDB, dbMode } from "../config/db.js";
import { ensureCatalogSeeded } from "./bootstrapCatalog.js";

const run = async () => {
  await connectDB();
  const result = await ensureCatalogSeeded({ force: true });
  console.log(`🎉 Seeded ${result.products} products (${dbMode} mode).`);
  if (dbMode === "mongodb") {
    await mongoose.disconnect();
  }
  process.exit(0);
};

run().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
