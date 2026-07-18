import Product from "../models/Product.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Query from "../models/Query.js";
import {
  cancelOrderCore,
  requestReturnCore,
  findLatestCancellableOrder,
  findLatestReturnableOrder,
} from "./orderController.js";
import {
  classifyCategory,
  classifyUrgency,
  computePriority,
  priceReply,
  suggestionReply,
  RETURN_POLICY,
} from "./aiController.js";

// ---- "Automatic Orders" simulation -----------------------------------------------
// Powers the admin dashboard's Automatic Orders toggle. Each call to
// POST /api/simulation/step performs ONE tick of simulated marketplace
// activity — a new order from a (simulated) customer with a fresh email,
// and/or a customer question with an AI-generated answer — using the exact
// same DB logic as real traffic, so the dashboard updates automatically as
// if real customers were shopping. The frontend polls this on an interval
// while the toggle is on.

const FIRST_NAMES = ["Aarav", "Vivaan", "Isha", "Ananya", "Kabir", "Diya", "Rohan", "Meera", "Aditya", "Sneha", "Karan", "Priya"];
const LAST_NAMES = ["Sharma", "Verma", "Iyer", "Kapoor", "Reddy", "Gupta", "Nair", "Singh", "Mehta", "Chowdhury"];
const CITIES = [
  { city: "Mumbai", state: "Maharashtra" },
  { city: "Bengaluru", state: "Karnataka" },
  { city: "Delhi", state: "Delhi" },
  { city: "Pune", state: "Maharashtra" },
  { city: "Ahmedabad", state: "Gujarat" },
  { city: "Chennai", state: "Tamil Nadu" },
  { city: "Hyderabad", state: "Telangana" },
];

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randPhone = () => `${rand(["6", "7", "8", "9"])}${String(randInt(0, 999999999)).padStart(9, "0")}`;

const ORDER_STATUS_WEIGHTS = [
  "placed",
  "placed",
  "confirmed",
  "confirmed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "delivered",
  "delivered",
];

const STATUS_NOTE = {
  placed: "Order placed",
  confirmed: "Order confirmed by seller",
  shipped: "Shipped / dispatched",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
};

// Get a random *existing* simulated customer 65% of the time (so orders and
// queries accumulate against the same handful of demo emails, like a real
// storefront), otherwise mint a brand-new simulated email/customer.
const getSimulatedCustomer = async () => {
  const reuseExisting = Math.random() < 0.65;
  if (reuseExisting) {
    const [existing] = await User.aggregate([
      { $match: { email: /^sim\./ } },
      { $sample: { size: 1 } },
    ]);
    if (existing) return User.findById(existing._id);
  }

  const first = rand(FIRST_NAMES);
  const last = rand(LAST_NAMES);
  const email = `sim.${first.toLowerCase()}.${Date.now().toString(36)}${randInt(
    10,
    99
  )}@stylenest.demo`;

  const user = new User({ name: `${first} ${last}`, email, role: "customer" });
  await user.setPassword(Math.random().toString(36).slice(2) + "Aa1!");
  await user.save();
  return user;
};

// Place one simulated order for a customer using real catalog stock/pricing.
const simulateOrder = async (customer) => {
  const itemCount = randInt(1, 2);
  const candidates = await Product.aggregate([
    { $match: { stockQuantity: { $gt: 0 } } },
    { $sample: { size: itemCount } },
  ]);
  if (candidates.length === 0) return null;

  let totalAmount = 0;
  const orderItems = [];
  for (const p of candidates) {
    const qty = Math.min(p.stockQuantity, randInt(1, 2));
    if (qty <= 0) continue;
    await Product.findByIdAndUpdate(p._id, { $inc: { stockQuantity: -qty } });
    totalAmount += p.price * qty;
    orderItems.push({ productId: p._id, title: p.title, image: p.images?.[0] || "", price: p.price, qty });
  }
  if (orderItems.length === 0) return null;

  const { city, state } = rand(CITIES);
  const status = rand(ORDER_STATUS_WEIGHTS);
  const eta = new Date();
  eta.setDate(eta.getDate() + 5);

  const order = await Order.create({
    userId: customer._id,
    items: orderItems,
    totalAmount,
    shippingAddress: {
      line1: `${randInt(1, 999)}, ${rand(["MG Road", "Park Street", "Ring Road", "Station Road", "Main Bazaar"])}`,
      city,
      state,
      pincode: String(randInt(100000, 999999)),
      phone: randPhone(),
    },
    paymentMethod: "COD",
    paymentStatus: "pending",
    status,
    estimatedDelivery: eta,
    timeline: [{ status, note: `${STATUS_NOTE[status]} (simulated order)`, at: new Date() }],
  });

  return order;
};

// Ask one simulated customer question and log it (with an automated action
// when it's a return/cancellation), exactly like a real chat message would.
const simulateQuery = async (customer) => {
  const category = rand([
    "price_inquiry",
    "product_suggestion",
    "order_status",
    "return_refund",
    "return_refund", // weighted up slightly — this is the flow item 2/4/5 care about
    "general",
  ]);

  let question = "";
  let reply = "";
  let urgency = "low";
  let relatedProductValue = 0;
  let relatedOrderId;

  if (category === "price_inquiry") {
    const p = await Product.aggregate([{ $sample: { size: 1 } }]);
    question = `What's the price of ${p[0]?.title || "this product"}?`;
    reply = priceReply(p[0]);
    relatedProductValue = p[0]?.price || 0;
    urgency = classifyUrgency(question);
  } else if (category === "product_suggestion") {
    question = rand(["Suggest me something nice", "Any recommendations for me?", "Show me popular products"]);
    const s = await suggestionReply(question);
    reply = s.reply;
    relatedProductValue = s.products?.[0]?.price || 0;
    urgency = "low";
  } else if (category === "order_status") {
    const order = await Order.findOne({ userId: customer._id }).sort({ createdAt: -1 });
    question = "Where is my order? When will it arrive?";
    reply = order
      ? `Your most recent order #${order._id.toString().slice(-8).toUpperCase()} is currently "${order.status}".`
      : "You don't have any orders yet.";
    relatedOrderId = order?._id;
    relatedProductValue = order?.totalAmount || 0;
    urgency = classifyUrgency(question);
  } else if (category === "return_refund") {
    const wantsCancel = Math.random() < 0.5;
    question = wantsCancel
      ? "Please cancel my order, I don't need it anymore."
      : "I want to return my order and get a refund.";
    urgency = "high"; // return/refund/cancellation is always high urgency

    if (wantsCancel) {
      const order = await findLatestCancellableOrder(customer._id);
      if (order) {
        await cancelOrderCore(order, { by: "ai", reason: "Simulated customer cancellation" });
        reply = `Order #${order._id.toString().slice(-8).toUpperCase()} has been cancelled automatically.`;
        relatedOrderId = order._id;
        relatedProductValue = order.totalAmount;
      } else {
        reply = "No eligible (pre-shipping) order found to cancel right now.";
      }
    } else {
      const order = await findLatestReturnableOrder(customer._id);
      if (order) {
        await requestReturnCore(order, { by: "ai", reason: "Simulated customer return request" });
        reply = `A return/refund request for order #${order._id
          .toString()
          .slice(-8)
          .toUpperCase()} has been created automatically. ${RETURN_POLICY}`;
        relatedOrderId = order._id;
        relatedProductValue = order.totalAmount;
      } else {
        reply = "No delivered order found yet that's eligible for a return — " + RETURN_POLICY;
      }
    }
  } else {
    question = rand(["Hi, do you have any ongoing offers?", "Is Cash on Delivery available?", "Thanks for the help!"]);
    reply = "Thanks for reaching out! Let us know if you have any product, order, or return questions. 🙂";
    urgency = "low";
  }

  const priority = computePriority(urgency, relatedProductValue);

  const query = await Query.create({
    userId: customer._id,
    customerId: customer.customerId || customer._id.toString(),
    customerEmail: customer.email,
    customerName: customer.name,
    question,
    answer: reply,
    category,
    urgency,
    priority,
    relatedProductValue,
    relatedOrderId,
    status: "answered",
  });

  return query;
};

// POST /api/simulation/step  (seller/admin) — one tick of simulated activity.
export const simulationStep = async (req, res, next) => {
  try {
    const customer = await getSimulatedCustomer();

    let order = null;
    if (Math.random() < 0.75) {
      order = await simulateOrder(customer);
    }

    let query = null;
    if (Math.random() < 0.65) {
      query = await simulateQuery(customer);
    }

    res.json({
      customer: { email: customer.email, customerId: customer.customerId, name: customer.name },
      order,
      query,
    });
  } catch (err) {
    next(err);
  }
};
