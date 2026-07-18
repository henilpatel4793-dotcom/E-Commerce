import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    sku: { type: Number, unique: true, sparse: true, index: true }, // external catalog id (bulk import idempotency)
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, min: 0 }, // original price for discount display
    category: {
      type: String,
      required: true,
      index: true,
    },
    brand: { type: String, default: "" },
    stockQuantity: { type: Number, default: 0, min: 0 },
    images: [{ type: String }],
    ratingsAvg: { type: Number, default: 0 },
    ratingsCount: { type: Number, default: 0 },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

// Text index for basic search fallback
productSchema.index({ title: "text", description: "text", brand: "text", tags: "text" });

export default mongoose.model("Product", productSchema);
