import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    title: String,
    brand: String,
    image: String,
    price: Number,
    qty: { type: Number, default: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: [orderItemSchema],
    itemsSubtotal: { type: Number, default: 0 },
    shippingFee: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    couponCode: { type: String, default: "" },
    totalAmount: { type: Number, required: true },
    shippingAddress: {
      fullName: String,
      label: String,
      line1: String,
      city: String,
      state: String,
      pincode: String,
      phone: {
        type: String,
        validate: {
          validator: (v) => /^\d{10}$/.test(v || ""),
          message: "Invalid number — phone number must be exactly 10 digits.",
        },
      },
    },
    paymentMethod: { type: String, enum: ["COD", "ONLINE", "UPI"], default: "COD" },
    cardLast4: { type: String },
    upiId: { type: String },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    status: {
      type: String,
      enum: ["placed", "confirmed", "shipped", "out_for_delivery", "delivered", "rejected", "cancelled"],
      default: "placed",
      index: true,
    },
    estimatedDelivery: { type: Date },
    timeline: [
      {
        status: String,
        note: String,
        at: { type: Date, default: Date.now },
        _id: false,
      },
    ],
    cancellation: {
      reason: { type: String, default: "" },
      cancelledBy: { type: String, enum: ["customer", "ai", "seller", "admin"], default: undefined },
      cancelledAt: { type: Date },
    },
    returnRequest: {
      status: {
        type: String,
        enum: ["none", "requested", "approved", "rejected", "refunded"],
        default: "none",
      },
      reason: { type: String, default: "" },
      requestedBy: { type: String, enum: ["customer", "ai"], default: undefined },
      requestedAt: { type: Date },
      resolvedAt: { type: Date },
    },
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ "items.productId": 1, createdAt: -1 });

export default mongoose.model("Order", orderSchema);
