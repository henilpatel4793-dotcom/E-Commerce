import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

// Statuses considered "before shipping" — cancellable window.
const CANCELLABLE_STATUSES = ["placed", "confirmed"];

const productDetailsOf = (order) =>
  order.items.map((i) => `${i.title} × ${i.qty}`).join(", ");

// ---- Shared core logic used by both the REST endpoints (My Orders page)
// and the AI assistant (aiController), so "manual" and "AI-driven" actions
// always follow the exact same business rules and touch the DB the same way.

// Cancel an order in place. Throws an httpError if not eligible.
export const cancelOrderCore = async (order, { by = "customer", reason = "" } = {}) => {
  if (!CANCELLABLE_STATUSES.includes(order.status)) {
    throw httpError(
      400,
      `This order can no longer be cancelled — it's already "${order.status.replace(/_/g, " ")}". Orders can only be cancelled before they're shipped.`
    );
  }
  order.status = "cancelled";
  order.cancellation = {
    reason: reason || "Cancelled by customer",
    cancelledBy: by,
    cancelledAt: new Date(),
  };
  order.timeline.push({
    status: "cancelled",
    note: by === "ai" ? "Cancelled via AI assistant" : "Cancelled by customer",
    at: new Date(),
  });

  // Restock items since the order never shipped.
  for (const item of order.items) {
    if (item.productId) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { stockQuantity: item.qty } }).catch(() => {});
    }
  }

  await order.save();
  return order;
};

// Create a return/refund request. Throws an httpError if not eligible.
export const requestReturnCore = async (order, { by = "customer", reason = "" } = {}) => {
  if (order.status !== "delivered") {
    throw httpError(
      400,
      `Return/refund requests can only be created for delivered orders — this order is currently "${order.status.replace(/_/g, " ")}".`
    );
  }
  if (order.returnRequest?.status && order.returnRequest.status !== "none") {
    throw httpError(400, "A return/refund request already exists for this order.");
  }
  order.returnRequest = {
    status: "requested",
    reason: reason || "Return/refund requested by customer",
    requestedBy: by,
    requestedAt: new Date(),
  };
  order.timeline.push({
    status: "return_requested",
    note: by === "ai" ? "Return/refund requested via AI assistant" : "Return/refund requested by customer",
    at: new Date(),
  });
  await order.save();
  return order;
};

// Most recent order for a user that's still eligible to be cancelled.
export const findLatestCancellableOrder = (userId) =>
  Order.findOne({ userId, status: { $in: CANCELLABLE_STATUSES } }).sort({ createdAt: -1 });

// Most recent delivered order for a user that has no return request yet.
export const findLatestReturnableOrder = (userId) =>
  Order.findOne({ userId, status: "delivered", "returnRequest.status": { $in: [null, "none"] } }).sort({
    createdAt: -1,
  });

// POST /api/orders  — place an order (COD or simulated card payment).
// Prices verified against DB, NOT trusted from client. Card numbers/CVV are
// NEVER sent to or stored by the backend — only a masked last4 for display.
export const createOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { items, shippingAddress, paymentMethod, cardLast4 } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Cart is empty." });
    }

    // Shipping phone and pincode must be valid.
    const phone = String(shippingAddress?.phone || "").trim();
    const pincode = String(shippingAddress?.pincode || "").trim();
    if (!/^\d{10}$/.test(phone)) {
      return res.status(400).json({
        message: "Invalid number — please enter a valid 10-digit phone number.",
      });
    }
    if (!/^\d{6}$/.test(pincode)) {
      return res.status(400).json({ message: "Invalid pincode — pincode must be exactly 6 digits." });
    }

    const isCard = paymentMethod === "ONLINE" || paymentMethod === "CARD";

    let order;
    const sellerIds = new Set(); // sellers to notify
    await session.withTransaction(async () => {
      let totalAmount = 0;
      const orderItems = [];

      for (const it of items) {
        const product = await Product.findById(it.productId).session(session);
        if (!product) throw httpError(400, `Product not found: ${it.productId}`);
        const qty = Math.max(1, Number(it.qty) || 1);

        // Inventory concurrency: only decrement if enough stock (atomic guard)
        if (product.stockQuantity < qty) {
          throw httpError(409, `"${product.title}" is out of stock.`);
        }
        product.stockQuantity -= qty;
        await product.save({ session });

        if (product.sellerId) sellerIds.add(product.sellerId.toString());

        totalAmount += product.price * qty; // server-side price
        orderItems.push({
          productId: product._id,
          title: product.title,
          image: product.images?.[0] || "",
          price: product.price,
          qty,
        });
      }

      const eta = new Date();
      eta.setDate(eta.getDate() + 5); // estimated delivery: ~5 days

      const created = await Order.create(
        [
          {
            userId: req.user._id,
            items: orderItems,
            totalAmount,
            shippingAddress,
            paymentMethod: isCard ? "ONLINE" : "COD",
            paymentStatus: isCard ? "paid" : "pending",
            cardLast4: isCard ? (cardLast4 || "").slice(-4) : undefined,
            status: "placed",
            estimatedDelivery: eta,
            timeline: [
              { status: "placed", note: "Order placed", at: new Date() },
              ...(isCard ? [{ status: "placed", note: "Card payment received", at: new Date() }] : []),
            ],
          },
        ],
        { session }
      );
      order = created[0];
    });

    try {
      const user = await User.findById(req.user._id);
      if (user) {
        const normalizedAddress = {
          label: shippingAddress?.label || "Home",
          line1: shippingAddress?.line1 || "",
          city: shippingAddress?.city || "",
          state: shippingAddress?.state || "",
          pincode,
          phone,
        };
        const existingIndex = user.addresses.findIndex((addr) => {
          const sameContact = String(addr.phone || "") === phone;
          const sameLocation = String(addr.line1 || "") === String(normalizedAddress.line1 || "");
          return sameContact && sameLocation;
        });
        if (existingIndex >= 0) {
          user.addresses[existingIndex] = normalizedAddress;
        } else {
          user.addresses.push(normalizedAddress);
        }
        await user.save();
      }
    } catch {
      // Best-effort: address persistence should not break checkout.
    }

    // Notify each seller whose product was ordered (best-effort, outside txn)
    if (sellerIds.size > 0) {
      const shortId = order._id.toString().slice(-8).toUpperCase();
      await Notification.insertMany(
        [...sellerIds].map((sid) => ({
          userId: sid,
          type: "order",
          title: "New order received! 🎉",
          message: `Order #${shortId} • ${order.items.length} item(s) • ₹${order.totalAmount.toLocaleString(
            "en-IN"
          )} (${isCard ? "Paid Online" : "COD"})`,
          orderId: order._id,
        }))
      ).catch(() => {});
    }

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  } finally {
    session.endSession();
  }
};

// GET /api/orders/mine — Row-level security: only own orders
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id — only owner (or admin)
export const getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });
    if (req.user.role !== "admin" && order.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "This is not your order." });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/seller/incoming
// Seller: orders containing their own products. Admin: every order on the platform.
export const getSellerOrders = async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role !== "admin") {
      const myProductIds = await Product.find({ sellerId: req.user._id }).distinct("_id");
      filter = { "items.productId": { $in: myProductIds } };
    }
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .populate("userId", "name email");
    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

// Allowed seller-driven transitions
const NEXT = {
  placed: ["confirmed", "rejected"],
  confirmed: ["shipped"],
  shipped: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
};
const NOTE = {
  confirmed: "Order confirmed by seller",
  rejected: "Order rejected by seller",
  shipped: "Shipped / dispatched",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
};

// PATCH /api/orders/:id/status  (seller/admin)  body: { status }
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });

    // Seller must own at least one product in the order (admin bypasses)
    if (req.user.role !== "admin") {
      const owns = await Product.exists({
        _id: { $in: order.items.map((i) => i.productId) },
        sellerId: req.user._id,
      });
      if (!owns) {
        return res.status(403).json({ message: "You cannot manage this order." });
      }
    }

    const allowed = NEXT[order.status] || [];
    if (!allowed.includes(status)) {
      return res
        .status(400)
        .json({ message: `Cannot change status from "${order.status}" to "${status}".` });
    }

    order.status = status;
    order.timeline.push({ status, note: NOTE[status] || status, at: new Date() });
    await order.save();
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/cancel — customer self-serve cancellation.
// Only allowed while the order hasn't shipped yet ("placed" or "confirmed").
export const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });
    if (order.userId.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "This is not your order." });
    }
    await cancelOrderCore(order, { by: req.user.role === "admin" ? "admin" : "customer", reason: req.body?.reason });
    res.json({ order, message: "Order cancelled successfully." });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/return — customer self-serve return/refund request.
// Only allowed for orders already marked "delivered".
export const requestReturn = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });
    if (order.userId.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "This is not your order." });
    }
    await requestReturnCore(order, { by: "customer", reason: req.body?.reason });
    res.json({ order, message: "Return/refund request submitted." });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/admin/returns  (seller/admin)
// Powers the "Return & Refund Requests" dashboard section: every cancelled
// order plus every order with an active/resolved return request.
export const getReturnRequests = async (req, res, next) => {
  try {
    let filter = {
      $or: [{ status: "cancelled" }, { "returnRequest.status": { $nin: [null, "none"] } }],
    };
    if (req.user.role !== "admin") {
      const myProductIds = await Product.find({ sellerId: req.user._id }).distinct("_id");
      filter = { $and: [filter, { "items.productId": { $in: myProductIds } }] };
    }
    const orders = await Order.find(filter)
      .sort({ updatedAt: -1 })
      .populate("userId", "name email customerId");

    const requests = orders.map((o) => ({
      _id: o._id,
      orderId: o._id,
      customerEmail: o.userId?.email || "—",
      customerId: o.userId?.customerId || o.userId?._id || "—",
      customerName: o.userId?.name || "—",
      productDetails: productDetailsOf(o),
      totalAmount: o.totalAmount,
      type: o.status === "cancelled" ? "cancellation" : "return_refund",
      requestStatus: o.status === "cancelled" ? "cancelled" : o.returnRequest.status,
      reason: o.status === "cancelled" ? o.cancellation?.reason : o.returnRequest?.reason,
      requestedAt: o.status === "cancelled" ? o.cancellation?.cancelledAt : o.returnRequest?.requestedAt,
      requestedBy: o.status === "cancelled" ? o.cancellation?.cancelledBy : o.returnRequest?.requestedBy,
    }));

    res.json({ requests });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/return-status  (seller/admin) body: { status }
// Lets the seller/admin move a return request through approved -> refunded (or reject it).
const RETURN_NEXT = {
  requested: ["approved", "rejected"],
  approved: ["refunded"],
};
export const updateReturnStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });

    // Seller must own at least one product in the order (admin bypasses)
    if (req.user.role !== "admin") {
      const owns = await Product.exists({
        _id: { $in: order.items.map((i) => i.productId) },
        sellerId: req.user._id,
      });
      if (!owns) {
        return res.status(403).json({ message: "You cannot manage this order." });
      }
    }

    const current = order.returnRequest?.status || "none";
    const allowed = RETURN_NEXT[current] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: `Cannot change return status from "${current}" to "${status}".` });
    }

    order.returnRequest.status = status;
    order.returnRequest.resolvedAt = new Date();
    order.timeline.push({ status: `return_${status}`, note: `Return request ${status}`, at: new Date() });
    await order.save();
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

function httpError(status, message) {
  const e = new Error(message);
  e.statusCode = status;
  return e;
}
