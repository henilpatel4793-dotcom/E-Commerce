import "dotenv/config";
import mongoose from "mongoose";
import { connectDB, dbMode } from "../config/db.js";
import { ensureCatalogSeeded } from "./bootstrapCatalog.js";

const run = async () => {
  await connectDB();
  const result = await ensureCatalogSeeded({ force: false });
  console.log(`📦 Catalog import check complete: ${result.products} products ready (${dbMode} mode).`);
  if (dbMode === "mongodb") {
    await mongoose.disconnect();
  }
  process.exit(0);
};

run().catch((err) => {
  console.error("❌ Import failed:", err);
  process.exit(1);
});
