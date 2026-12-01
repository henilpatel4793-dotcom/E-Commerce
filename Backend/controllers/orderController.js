import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { evaluateCoupon } from "./couponController.js";
import { catalogCache } from "../utils/cache.js";

const CANCELLABLE_STATUSES = ["placed", "confirmed"];

const productDetailsOf = (order) =>
  order.items.map((i) => `${i.title} × ${i.qty}`).join(", ");

const shortOrderId = (id) => String(id).slice(-8).toUpperCase();

async function notifyUser(userId, payload) {
  if (!userId) return;
  try {
    await Notification.create({ userId, ...payload });
  } catch {
    // Non-blocking notification
  }
}

export const cancelOrderCore = async (order, { by = "customer", reason = "" } = {}) => {
  if (!CANCELLABLE_STATUSES.includes(order.status)) {
    throw httpError(
      400,
      `This order can no longer be cancelled — it is already "${order.status.replace(/_/g, " ")}". Orders can only be cancelled before shipping.`
    );
  }

  order.status = "cancelled";
  if (order.paymentStatus === "paid") {
    order.paymentStatus = "refunded";
  }
  order.cancellation = {
    reason: reason || "Cancelled by customer",
    cancelledBy: by,
    cancelledAt: new Date(),
  };
  order.timeline.push({
    status: "cancelled",
    note: by === "ai" ? "Cancelled via assistant" : "Cancelled by customer",
    at: new Date(),
  });

  // Atomically restore inventory
  for (const item of order.items) {
    if (item.productId) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { stockQuantity: item.qty } }).catch(() => {});
    }
  }
  catalogCache.clear();

  await order.save();
  await notifyUser(order.userId, {
    type: "order",
    title: `Order #${shortOrderId(order._id)} cancelled`,
    message:
      order.paymentStatus === "refunded"
        ? "Your cancellation is confirmed. Any online payment will be refunded within 3–5 business days."
        : "Your order has been cancelled before dispatch.",
    orderId: order._id,
  });

  return order;
};

export const requestReturnCore = async (order, { by = "customer", reason = "" } = {}) => {
  if (order.status !== "delivered") {
    throw httpError(
      400,
      `Return requests can only be submitted for delivered orders — current status is "${order.status.replace(/_/g, " ")}".`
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
    note: by === "ai" ? "Return requested via assistant" : "Return requested by customer",
    at: new Date(),
  });

  await order.save();
  await notifyUser(order.userId, {
    type: "return",
    title: `Return requested for #${shortOrderId(order._id)}`,
    message: "We received your return request. The seller will review and arrange pickup shortly.",
    orderId: order._id,
  });

  return order;
};

export const findLatestCancellableOrder = (userId) =>
  Order.findOne({ userId, status: { $in: CANCELLABLE_STATUSES } }).sort({ createdAt: -1 });

export const findLatestReturnableOrder = (userId) =>
  Order.findOne({ userId, status: "delivered", "returnRequest.status": { $in: [null, "none"] } }).sort({
    createdAt: -1,
  });

// POST /api/orders — concurrency-safe atomic stock reservation + server-side pricing & coupons
export const createOrder = async (req, res, next) => {
  const reservedItems = [];
  try {
    const { items, shippingAddress, paymentMethod, cardLast4, upiId, couponCode } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Your cart is empty." });
    }

    const phone = String(shippingAddress?.phone || "").trim();
    const pincode = String(shippingAddress?.pincode || "").trim();
    if (!/^\d{10}$/.test(phone)) {
      return res.status(400).json({
        message: "Please enter a valid 10-digit mobile number.",
      });
    }
    if (!/^\d{6}$/.test(pincode)) {
      return res.status(400).json({ message: "Pincode must be exactly 6 digits." });
    }

    const normalizedMethod =
      paymentMethod === "UPI"
        ? "UPI"
        : paymentMethod === "ONLINE" || paymentMethod === "CARD"
        ? "ONLINE"
        : "COD";
    const isPrepaid = normalizedMethod === "ONLINE" || normalizedMethod === "UPI";

    let itemsSubtotal = 0;
    const orderItems = [];
    const sellerIds = new Set();

    // Atomic conditional stock decrement per item — works on standalone Mongo,
    // Atlas replica sets, and embedded mode without overselling under concurrency.
    for (const it of items) {
      const qty = Math.max(1, Math.min(50, Number(it.qty) || 1));
      const updated = await Product.findOneAndUpdate(
        { _id: it.productId, stockQuantity: { $gte: qty } },
        { $inc: { stockQuantity: -qty } },
        { new: true }
      );

      if (!updated) {
        const exists = await Product.findById(it.productId).select("title stockQuantity").lean();
        if (!exists) {
          throw httpError(400, "One of the items in your cart is no longer available.");
        }
        throw httpError(
          409,
          `"${exists.title}" only has ${exists.stockQuantity} left in stock.`
        );
      }

      reservedItems.push({ productId: updated._id, qty });
      if (updated.sellerId) sellerIds.add(updated.sellerId.toString());

      itemsSubtotal += updated.price * qty;
      orderItems.push({
        productId: updated._id,
        title: updated.title,
        brand: updated.brand || "",
        image: updated.images?.[0] || "",
        price: updated.price,
        qty,
      });
    }

    // Server-verified coupon & delivery calculation
    let discountAmount = 0;
    let appliedCode = "";
    let freeShipping = false;
    if (couponCode && String(couponCode).trim()) {
      const couponRes = await evaluateCoupon(couponCode, itemsSubtotal);
      if (couponRes.valid) {
        discountAmount = couponRes.discountAmount;
        appliedCode = couponRes.code;
        freeShipping = couponRes.freeShipping;
      }
    }

    const shippingFee = itemsSubtotal > 499 || freeShipping ? 0 : 49;
    const totalAmount = Math.max(0, itemsSubtotal - discountAmount + shippingFee);

    const eta = new Date();
    eta.setDate(eta.getDate() + 4);

    const normalizedAddress = {
      fullName: String(shippingAddress?.fullName || req.user.name || "").trim(),
      label: String(shippingAddress?.label || "Home").trim() || "Home",
      line1: String(shippingAddress?.line1 || "").trim(),
      city: String(shippingAddress?.city || "").trim(),
      state: String(shippingAddress?.state || "").trim(),
      pincode,
      phone,
    };

    const order = await Order.create({
      userId: req.user._id,
      items: orderItems,
      itemsSubtotal,
      shippingFee,
      discountAmount,
      couponCode: appliedCode,
      totalAmount,
      shippingAddress: normalizedAddress,
      paymentMethod: normalizedMethod,
      paymentStatus: isPrepaid ? "paid" : "pending",
      cardLast4: normalizedMethod === "ONLINE" ? String(cardLast4 || "").slice(-4) : undefined,
      upiId: normalizedMethod === "UPI" ? String(upiId || "").trim() : undefined,
      status: "placed",
      estimatedDelivery: eta,
      timeline: [
        { status: "placed", note: "Order placed", at: new Date() },
        ...(isPrepaid
          ? [
              {
                status: "placed",
                note: normalizedMethod === "UPI" ? "UPI payment verified" : "Card payment verified",
                at: new Date(),
              },
            ]
          : []),
      ],
    });

    catalogCache.clear();

    // Persist shipping address to customer's address book (best-effort)
    try {
      const user = await User.findById(req.user._id);
      if (user) {
        const existingIndex = user.addresses.findIndex(
          (addr) =>
            String(addr.phone || "") === phone &&
            String(addr.line1 || "").toLowerCase() === normalizedAddress.line1.toLowerCase()
        );
        if (existingIndex >= 0) {
          user.addresses[existingIndex] = {
            ...normalizedAddress,
            isDefault: user.addresses[existingIndex].isDefault,
          };
        } else {
          user.addresses.push({
            ...normalizedAddress,
            isDefault: user.addresses.length === 0,
          });
        }
        await user.save();
      }
    } catch {
      // Non-blocking
    }

    const sidShort = shortOrderId(order._id);

    // Notify customer
    await notifyUser(req.user._id, {
      type: "order",
      title: `Order #${sidShort} placed!`,
      message: `${order.items.length} item(s) • ₹${totalAmount.toLocaleString("en-IN")} • Arriving by ${eta.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`,
      orderId: order._id,
    });

    // Notify sellers
    if (sellerIds.size > 0) {
      await Notification.insertMany(
        [...sellerIds].map((sid) => ({
          userId: sid,
          type: "order",
          title: "New order received!",
          message: `Order #${sidShort} • ${order.items.length} item(s) • ₹${totalAmount.toLocaleString("en-IN")} (${normalizedMethod})`,
          orderId: order._id,
        }))
      ).catch(() => {});
    }

    res.status(201).json({ order });
  } catch (err) {
    // Compensate any reserved stock if order creation failed mid-flight
    for (const r of reservedItems) {
      await Product.findByIdAndUpdate(r.productId, { $inc: { stockQuantity: r.qty } }).catch(() => {});
    }
    next(err);
  }
};

// GET /api/orders/mine
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id
export const getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });

    let sellerOwnsItem = false;
    if (req.user.role === "seller") {
      sellerOwnsItem = Boolean(
        await Product.exists({
          _id: { $in: order.items.map((i) => i.productId) },
          sellerId: req.user._id,
        })
      );
    }

    if (
      req.user.role !== "admin" &&
      !sellerOwnsItem &&
      order.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "This is not your order." });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/seller/incoming
export const getSellerOrders = async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role !== "admin") {
      const myProductIds = await Product.find({ sellerId: req.user._id }).distinct("_id");
      filter = { "items.productId": { $in: myProductIds } };
    }
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .populate("userId", "name email customerId");
    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

const NEXT = {
  placed: ["confirmed", "rejected"],
  confirmed: ["shipped"],
  shipped: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
};
const NOTE = {
  confirmed: "Order confirmed by seller",
  rejected: "Order rejected by seller",
  shipped: "Package dispatched from fulfillment center",
  out_for_delivery: "Out for delivery with courier partner",
  delivered: "Delivered",
};

// PATCH /api/orders/:id/status  (seller/admin)
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });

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
    if (status === "delivered" && order.paymentStatus === "pending") {
      order.paymentStatus = "paid";
    }
    if (status === "rejected") {
      if (order.paymentStatus === "paid") order.paymentStatus = "refunded";
      for (const item of order.items) {
        if (item.productId) {
          await Product.findByIdAndUpdate(item.productId, { $inc: { stockQuantity: item.qty } }).catch(() => {});
        }
      }
      catalogCache.clear();
    }

    order.timeline.push({ status, note: NOTE[status] || status, at: new Date() });
    await order.save();

    await notifyUser(order.userId, {
      type: "order",
      title: `Order #${shortOrderId(order._id)}: ${NOTE[status] || status}`,
      message: productDetailsOf(order),
      orderId: order._id,
    });

    res.json({ order });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/cancel
export const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });
    if (order.userId.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "This is not your order." });
    }
    await cancelOrderCore(order, {
      by: req.user.role === "admin" ? "admin" : "customer",
      reason: req.body?.reason,
    });
    res.json({ order, message: "Order cancelled successfully." });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/return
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
      .limit(150)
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

// PATCH /api/orders/:id/return-status  (seller/admin)
const RETURN_NEXT = {
  requested: ["approved", "rejected"],
  approved: ["refunded"],
};
export const updateReturnStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });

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
    if (status === "refunded") {
      order.paymentStatus = "refunded";
    }
    order.timeline.push({ status: `return_${status}`, note: `Return request ${status}`, at: new Date() });
    await order.save();

    await notifyUser(order.userId, {
      type: "return",
      title: `Return ${status} for #${shortOrderId(order._id)}`,
      message:
        status === "refunded"
          ? `Refund of ₹${order.totalAmount.toLocaleString("en-IN")} has been processed.`
          : `Your return request status is now "${status}".`,
      orderId: order._id,
    });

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
