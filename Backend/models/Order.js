import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    title: String,
    image: String,
    price: Number,
    qty: { type: Number, default: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [orderItemSchema],
    totalAmount: { type: Number, required: true },
    shippingAddress: {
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
    paymentMethod: { type: String, enum: ["COD", "ONLINE"], default: "COD" },
    cardLast4: { type: String }, // masked — last 4 digits only, never full card number
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },
    // Order lifecycle: placed -> confirmed (seller accepts) -> shipped -> out_for_delivery -> delivered
    //                  (or rejected / cancelled)
    status: {
      type: String,
      enum: ["placed", "confirmed", "shipped", "out_for_delivery", "delivered", "rejected", "cancelled"],
      default: "placed",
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
    // Cancellation metadata — set whenever status becomes "cancelled"
    // (customer self-serve, or the AI assistant acting on their behalf).
    cancellation: {
      reason: { type: String, default: "" },
      cancelledBy: { type: String, enum: ["customer", "ai", "seller", "admin"], default: undefined },
      cancelledAt: { type: Date },
    },
    // Return / refund request lifecycle for DELIVERED orders. Independent of
    // `status` (which stays "delivered") so the delivery history is preserved.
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

export default mongoose.model("Order", orderSchema);
