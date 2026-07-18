import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Product from "../models/Product.js";

// ------------------------------------------------------------------
// Imports the 1000+ product catalog (originally provided as SQL
// INSERT statements) into MongoDB. Products are matched to the
// existing Product schema and upserted by `sku` (the original SQL
// product_id), so this script is safe to re-run — it will not
// create duplicates and will NOT touch/delete any existing data.
//
// Usage:  cd Backend && node utils/importAmazonProducts.js
// ------------------------------------------------------------------

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Real, keyword-matched photos from LoremFlickr (same approach as utils/seed.js)
const imgs = (kw) =>
  Array.from({ length: 4 }, (_, i) => `https://loremflickr.com/600/600/${kw}?lock=${i + 1}`);

// category -> loremflickr search keyword
const KEYWORD_MAP = {
  Mobiles: "smartphone",
  Laptops: "laptop",
  Tablets: "tablet",
  Wearables: "smartwatch",
  Audio: "headphones",
  Televisions: "television",
  "Home Appliances": "home,appliance",
  "Kitchen Appliances": "kitchen,appliance",
  Gaming: "gaming,controller",
  "Cameras & Accessories": "camera",
  Footwear: "shoes",
  "Fashion Apparel": "clothing",
  Books: "book",
  "Beauty & Personal Care": "cosmetics",
  "Health & Wellness": "supplement",
  "Toys & Games": "toys",
  Stationery: "stationery",
  "Grocery & Gourmet": "grocery",
  Furniture: "furniture",
  Jewellery: "jewellery",
  "Baby Care": "baby",
  "Pet Supplies": "petsupplies",
  "Home Decor": "homedecor",
  "Luggage & Bags": "luggage",
  Automotive: "automotive",
  "Sports & Fitness": "sports",
  "Electronics Accessories": "electronics",
  "Computer Accessories": "computer,accessory",
  General: "product",
};

const DESC_TEMPLATES = [
  (b, c) => `${b} brings you trusted quality in our ${c} collection — great value, fast delivery, and easy returns.`,
  (b, c) => `A popular pick from ${b} in ${c}. Backed by verified customer reviews and quick doorstep delivery.`,
  (b, c) => `Shop the ${b} range in ${c} — carefully selected for quality, durability, and everyday value.`,
  (b, c) => `${b} quality you can trust. A top-rated choice in ${c}, ready to ship in 24 hours.`,
];

const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));

const run = async () => {
  await connectDB();

  // Reuse the demo seller if it exists (from utils/seed.js), else create one.
  let seller = await User.findOne({ email: "seller@shop.com" });
  if (!seller) {
    seller = new User({ name: "Demo Seller", email: "seller@shop.com", role: "seller" });
    await seller.setPassword("seller1234");
    await seller.save();
    console.log("👤 Created demo seller account (seller@shop.com / seller1234)");
  }

  const raw = fs.readFileSync(path.join(__dirname, "data/products_import.json"), "utf-8");
  const items = JSON.parse(raw);
  console.log(`📦 Importing ${items.length} products (source: SQL catalog)...`);

  let created = 0;
  let updated = 0;
  let failed = 0;

  for (const it of items) {
    try {
      const kw = KEYWORD_MAP[it.category] || "product";
      // Add a modest "was" price so discount badges show, like the rest of the catalog.
      const mrp = Math.round((it.price * (1.12 + Math.random() * 0.28)) / 10) * 10;
      const descFn = DESC_TEMPLATES[it.sku % DESC_TEMPLATES.length];

      const doc = {
        sellerId: seller._id,
        sku: it.sku,
        title: it.title,
        description: descFn(it.brand, it.category),
        price: it.price,
        mrp,
        category: it.category,
        brand: it.brand,
        stockQuantity: randInt(5, 150),
        images: imgs(kw),
        tags: [it.brand.toLowerCase(), it.category.toLowerCase()],
        ratingsAvg: Math.round((3.5 + Math.random() * 1.5) * 10) / 10,
        ratingsCount: randInt(10, 800),
      };

      const result = await Product.findOneAndUpdate(
        { sku: it.sku },
        { $set: doc },
        { upsert: true, new: true, rawResult: true, setDefaultsOnInsert: true }
      );

      if (result.lastErrorObject?.updatedExisting) updated++;
      else created++;
    } catch (err) {
      failed++;
      console.error(`  ✗ Failed: ${it.title} — ${err.message}`);
    }
  }

  const totalNow = await Product.countDocuments();
  console.log("\n✅ Import complete!");
  console.log(`   Created: ${created}   Updated: ${updated}   Failed: ${failed}`);
  console.log(`   Total products in database now: ${totalNow}`);

  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
