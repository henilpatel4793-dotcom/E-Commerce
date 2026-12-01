import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    sku: { type: Number, unique: true, sparse: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    highlights: [{ type: String }],
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, min: 0 },
    discountPct: { type: Number, default: 0, min: 0, max: 99, index: true },
    category: {
      type: String,
      required: true,
      index: true,
    },
    brand: { type: String, default: "", index: true },
    stockQuantity: { type: Number, default: 0, min: 0, index: true },
    images: [{ type: String }],
    ratingsAvg: { type: Number, default: 0, index: true },
    ratingsCount: { type: Number, default: 0 },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

// Keep discountPct synchronized so large-scale sort/filter by discount uses an index
productSchema.pre("save", function (next) {
  if (this.mrp && this.mrp > this.price && this.price >= 0) {
    this.discountPct = Math.round(((this.mrp - this.price) / this.mrp) * 100);
  } else {
    this.discountPct = 0;
  }
  next();
});

// Compound indexes for high-volume storefront filtering and sorting
productSchema.index({ category: 1, price: 1 });
productSchema.index({ category: 1, ratingsAvg: -1 });
productSchema.index({ category: 1, discountPct: -1 });
productSchema.index({ brand: 1, category: 1 });
productSchema.index({ stockQuantity: 1, ratingsAvg: -1 });
productSchema.index({ createdAt: -1 });

// Weighted text index for full-text search
productSchema.index(
  { title: "text", brand: "text", category: "text", tags: "text", description: "text" },
  { weights: { title: 10, brand: 6, category: 5, tags: 4, description: 1 } }
);

export default mongoose.model("Product", productSchema);
