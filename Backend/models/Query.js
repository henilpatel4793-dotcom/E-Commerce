import mongoose from "mongoose";

const querySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // null for guests
    customerId: { type: String, required: true }, // e.g. "CUST00001" or "GUEST"
    customerEmail: { type: String, required: true },
    customerName: { type: String, default: "" },

    question: { type: String, required: true },
    answer: { type: String, required: true },

    category: {
      type: String,
      enum: [
        "product_suggestion",
        "price_inquiry",
        "cart_action",
        "order_status",
        "return_refund",
        "general",
      ],
      default: "general",
    },

    urgency: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "low",
    },

    // Numeric priority used to sort/triage the support inbox. Return, refund
    // and cancellation requests always start from the "high" urgency floor,
    // and the score climbs further with the value of the product involved
    // (a delayed ₹50,000 order is more urgent to resolve than a ₹200 one).
    priority: { type: Number, default: 10 },
    relatedProductValue: { type: Number, default: 0 },

    // Set when this query resulted in an automated order action.
    relatedOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },

    status: {
      type: String,
      enum: ["answered", "feedback_requested", "closed"],
      default: "feedback_requested",
    },

    // Set by a seller/admin from the dashboard once they've handled this
    // query. Resolved queries are excluded from the Customer Queries list.
    resolved: { type: Boolean, default: false },

    feedback: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String, default: "" },
      submittedAt: { type: Date },
    },
  },
  { timestamps: true }
);

querySchema.index({ createdAt: -1 });

export default mongoose.model("Query", querySchema);
