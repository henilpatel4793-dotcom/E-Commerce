import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Query from "../models/Query.js";
import { chatComplete, chatJSON, groqEnabled } from "../utils/groq.js";
import {
  cancelOrderCore,
  requestReturnCore,
  findLatestCancellableOrder,
  findLatestReturnableOrder,
} from "./orderController.js";

const NO_AI = {
  message:
    "AI is not configured. Add GROQ_API_KEY to backend/.env to enable AI features.",
};

// Shown verbatim for return/refund questions — kept fixed so the assistant
// never improvises store policy.
const RETURN_POLICY =
  "You can return most items within 7 days of delivery, as long as they're unused and in their original packaging. " +
  "To start a return: open 'My Orders', pick the order, and tap 'Return / Refund' (or just tell me which order and I can point you there). " +
  "Once we receive the returned item back, refunds are processed within 5–7 business days — to your original payment method for card orders, or as store credit for Cash on Delivery orders.";

// ---- Lightweight rule-based fallbacks -------------------------------------------------
// Used whenever the AI API isn't configured, and as a safety net if the AI's
// own classification comes back missing or invalid — the chatbot must keep
// working (search, price, cart, order status, returns) even without an LLM.

const classifyCategory = (text) => {
  const t = (text || "").toLowerCase();
  if (/\breturn\b|\brefund\b|\bexchange\b|\bcancel\b/.test(t)) return "return_refund";
  if (
    /order status|track (my )?order|where is my order|order kaha|kab aayega|delivery status|when will .*(arrive|deliver)|has my order/.test(
      t
    )
  )
    return "order_status";
  if (/\bprice\b|\bcost\b|kitna|₹|how much|\bmrp\b/.test(t)) return "price_inquiry";
  if (
    /remove .*cart|remove .*from cart|delete .*cart|delete .*from cart|remove (this|that)|remove (it|them)|take it out|checkout|place order|buy now|buy it|order now|order (kar|now)|purchase|cart me daal|checkout kar/.test(
      t
    )
  )
    return "cart_action";
  if (/add .*cart|cart.*add|cart me daal|put .* in cart|add to bag|add to basket/.test(t))
    return "cart_action";
  if (/suggest|recommend|show me|find me|looking for|options? for|kuch achha|kya lu|something nice|something good/.test(t))
    return "product_suggestion";
  return "general";
};

const classifyUrgency = (text) => {
  const t = (text || "").toLowerCase();
  if (
    /urgent|asap|immediately|angry|frustrat|worst|scam|fraud|damaged|broken|not received|never arrived|complain|escalate|refund now|missing item/.test(
      t
    )
  )
    return "high";
  if (/delay|late|still waiting|not yet|when will|long time|overdue/.test(t)) return "medium";
  return "low";
};

// Distinguish "cancel my order" from "return/refund/exchange" within the
// return_refund category, so the automation calls the right core action.
const classifyReturnIntent = (text) => {
  const t = (text || "").toLowerCase();
  if (/\bcancel\b/.test(t)) return "cancel";
  return "return";
};

// Priority score for the Customer Queries dashboard. Urgency should map
// proportionally to the priority bands, and the combined score must never
// exceed 100 so the inbox stays comparable across all queries.
const computePriority = (urgency, productValue = 0) => {
  const urgencyScore = { low: 20, medium: 60, high: 100 }[urgency] ?? 20;
  const valueScore = Math.min(40, Math.round((Number(productValue) || 0) / 1000));
  return Math.min(100, urgencyScore + valueScore);
};

// Resolve a product from free text, grounded against the real catalog —
// prices and availability are NEVER trusted to the AI's imagination.
const findProductByText = async (text) => {
  const q = (text || "").trim();
  if (!q) return null;
  try {
    const byText = await Product.find({ $text: { $search: q } }).limit(1);
    if (byText[0]) return byText[0];
  } catch {
    /* text index may not match this query — fall through to regex */
  }
  const words = q.split(/\s+/).filter(Boolean).slice(0, 6);
  if (words.length === 0) return null;
  const re = new RegExp(words.join("|"), "i");
  return Product.findOne({ $or: [{ title: re }, { brand: re }, { tags: re }] });
};

const priceReply = (p) =>
  p
    ? `**${p.title}** is priced at ₹${p.price.toLocaleString("en-IN")}${
        p.mrp && p.mrp > p.price ? ` (MRP ₹${p.mrp.toLocaleString("en-IN")})` : ""
      }.`
    : "I couldn't find that exact product — try searching for it up top and I'll help from there!";

const escapeRegExp = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseQtyFromText = (text) => {
  const t = (text || "").toLowerCase();
  const numberWordMap = {
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
  };
  const qtyMatch = t.match(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\b/);
  if (!qtyMatch) return 1;
  const raw = qtyMatch[1];
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? numberWordMap[raw] || 1 : Math.max(1, parsed);
};

const inferRequestedCategory = (text, categories = []) => {
  const q = (text || "").toLowerCase().trim();
  if (!q) return null;

  const aliasMap = {
    headphones: ["headphone", "earphone", "earphones", "earbud", "earbuds", "headset"],
    shoes: ["shoe", "sneaker", "sneakers", "footwear", "boot", "boots"],
    phone: ["mobile", "mobiles", "smartphone", "smartphones"],
    shirt: ["tshirt", "tshirts", "top", "tops", "tee", "tees", "kurta"],
    laptop: ["notebook", "ultrabook"],
    watch: ["smartwatch", "smartwatches"],
    bag: ["backpack", "backpacks", "handbag", "handbags", "tote", "totes"],
    perfume: ["fragrance", "fragrances", "deodorant", "deodorants", "cologne"],
    camera: ["dslr", "camcorder"],
  };

  const tokens = q
    .replace(/\b(suggest|show|recommend|give|me|some|few|products?|items?|for|in|of|the|a|an)\b/g, " ")
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((token) => token.replace(/s$/, ""));

  const canonicalMatch = Object.entries(aliasMap).find(([, aliases]) =>
    aliases.some((alias) => tokens.some((token) => token === alias || alias.includes(token) || token.includes(alias)))
  );
  if (canonicalMatch) return canonicalMatch[0].charAt(0).toUpperCase() + canonicalMatch[0].slice(1);

  const categoryMatch = (categories || [])
    .map((category) => (category || "").toLowerCase())
    .find((category) => tokens.some((token) => category.includes(token) || token.includes(category)));
  if (categoryMatch) return categoryMatch.charAt(0).toUpperCase() + categoryMatch.slice(1);

  return tokens[0] || null;
};

const suggestionReply = async (text) => {
  const q = (text || "").trim();
  let matches = [];
  const categories = await Product.distinct("category");
  const requestedCategory = inferRequestedCategory(q, categories);

  const buildFilter = (query) => {
    const cleanedQuery = (query || "")
      .replace(/\b(suggest|show|recommend|give|me|some|few|products?|items?|for|in|of|the|a|an)\b/gi, " ")
      .trim();
    const words = cleanedQuery.split(/\s+/).filter(Boolean).slice(0, 6);
    const re = words.length ? new RegExp(words.join("|"), "i") : null;
    const categoryQuery = requestedCategory ? new RegExp(escapeRegExp(requestedCategory), "i") : null;
    const base = {
      $or: [
        ...(re ? [{ title: re }, { brand: re }, { tags: re }, { category: re }, { description: re }] : []),
        ...(categoryQuery ? [{ title: categoryQuery }, { brand: categoryQuery }, { tags: categoryQuery }, { category: categoryQuery }, { description: categoryQuery }] : []),
      ],
    };
    return re || categoryQuery ? base : {};
  };

  try {
    if (q) {
      matches = await Product.find(buildFilter(q)).sort({ ratingsAvg: -1 }).limit(4);
    }
  } catch {
    /* ignore */
  }

  if (matches.length === 0 && requestedCategory) {
    matches = await Product.find({ category: { $regex: new RegExp(escapeRegExp(requestedCategory), "i") } }).sort({
      ratingsAvg: -1,
    }).limit(4);
  }

  if (matches.length === 0 && !requestedCategory) {
    matches = await Product.find().sort({ ratingsAvg: -1 }).limit(4);
  }

  if (matches.length === 0) {
    return {
      reply: requestedCategory
        ? `I couldn't find matching products in the "${requestedCategory}" category right now.`
        : "I couldn't find matching products right now — try browsing a category!",
      products: [],
    };
  }

  const lines = matches.map((p) => `• ${p.title} — ₹${p.price.toLocaleString("en-IN")}`).join("\n");
  return {
    reply: requestedCategory
      ? `Here are a few ${requestedCategory.toLowerCase()} products I found:\n${lines}\n\nWant me to add any of these to your cart?`
      : `Here are a few I think you'll like:\n${lines}\n\nWant me to add any of these to your cart?`,
    products: matches,
  };
};

const orderStatusReply = async (user) => {
  if (!user) {
    return { reply: "Please log in so I can look up your order status. 🙂", orderId: null };
  }
  const order = await Order.findOne({ userId: user._id }).sort({ createdAt: -1 });
  if (!order) {
    return {
      reply: "You don't have any orders yet — once you place one, I can track it for you right here!",
      orderId: null,
    };
  }
  const label =
    {
      placed: "placed and awaiting seller confirmation",
      confirmed: "confirmed and being prepared",
      shipped: "shipped and on its way",
      out_for_delivery: "out for delivery — should arrive today or tomorrow",
      delivered: "delivered",
      rejected: "rejected by the seller",
      cancelled: "cancelled",
    }[order.status] || order.status;
  const eta = order.estimatedDelivery
    ? ` Estimated delivery: ${new Date(order.estimatedDelivery).toLocaleDateString("en-IN")}.`
    : "";
  return {
    reply: `Your most recent order #${order._id
      .toString()
      .slice(-8)
      .toUpperCase()} (₹${order.totalAmount.toLocaleString("en-IN")}) is **${label}**.${eta}`,
    orderId: order._id,
  };
};

// Heuristic add-to-cart / buy-now extraction — used when the AI didn't
// (or couldn't) supply a usable action, so the assistant can still act.
const extractCartAction = (text) => {
  const normalized = (text || "").toLowerCase();
  const qty = parseQtyFromText(text);
  const isRemove = /remove|delete|take out|take it out|remove from cart|delete from cart/.test(normalized);
  const isPlaceOrder = /\b(place|submit|confirm)\s+(my\s+)?order\b|\bplace order\b|\bcheckout\b|\bproceed to checkout\b|\bplace my order\b|\bplace the order\b/.test(normalized);
  const isBuyNow = /\bbuy\b|\border\b/i.test(normalized) && !isPlaceOrder && !isRemove;
  const productText = text
    .replace(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\b/gi, " ")
    .replace(
      /\b(add|to|the|a|an|cart|buy|now|order|please|kar|do|dijiye|dijiyega|krdo|kro|mein|me|daal|dalna|is|this|remove|delete|take|out|from|my|go|checkout|place|submit|confirm|piece|pieces|pcs|qty|quantity|unit|units)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();

  if (isRemove) {
    return { type: "remove_from_cart", query: productText || text, qty };
  }
  if (isPlaceOrder) {
    return { type: "place_order", query: productText || "", qty };
  }
  return { type: isBuyNow ? "buy_now" : "add_to_cart", query: productText || text, qty };
};

// Compact product list to feed the model (keeps tokens small)
const compact = (p) => ({
  id: p._id.toString(),
  title: p.title,
  category: p.category,
  brand: p.brand,
  price: p.price,
  tags: p.tags,
});

// POST /api/ai/recommendations  { productId }  -> "You might also like"
export const recommendations = async (req, res, next) => {
  try {
    const { productId } = req.body;
    const base = await Product.findById(productId);
    if (!base) return res.status(404).json({ message: "Product not found." });

    // Candidate pool: same category first, then fill with others
    const pool = await Product.find({ _id: { $ne: base._id } })
      .limit(60)
      .lean();

    if (!groqEnabled()) {
      // Fallback: same-category, top-rated
      const fallback = pool
        .filter((p) => p.category === base.category)
        .sort((a, b) => b.ratingsAvg - a.ratingsAvg)
        .slice(0, 4);
      return res.json({ products: fallback, reasoning: "Similar items in this category." });
    }

    const json = await chatJSON([
      {
        role: "system",
        content:
          "You are a product recommendation engine for an e-commerce store. " +
          "From the candidate list, pick the 4 products most relevant to the base product " +
          "(complementary or similar). Return JSON: { ids: string[], reasoning: string }. " +
          "Only use ids that exist in the candidates.",
      },
      {
        role: "user",
        content: JSON.stringify({ base: compact(base), candidates: pool.map(compact) }),
      },
    ]);

    const ids = (json?.ids || []).slice(0, 4);
    const map = new Map(pool.map((p) => [p._id.toString(), p]));
    let products = ids.map((id) => map.get(id)).filter(Boolean);

    if (products.length === 0) {
      products = pool.filter((p) => p.category === base.category).slice(0, 4);
    }
    res.json({ products, reasoning: json?.reasoning || "Recommended for you." });
  } catch (err) {
    next(err);
  }
};

// POST /api/ai/search  { query }  -> natural-language / typo-tolerant search
export const smartSearch = async (req, res, next) => {
  try {
    const { query } = req.body;
    if (!query?.trim()) return res.json({ products: [], interpreted: "" });

    const pool = await Product.find().limit(80).lean();

    if (!groqEnabled()) {
      const q = query.toLowerCase();
      const products = pool
        .filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            (p.brand || "").toLowerCase().includes(q)
        )
        .slice(0, 12);
      return res.json({ products, interpreted: query });
    }

    const json = await chatJSON([
      {
        role: "system",
        content:
          "You are a smart product search for an e-commerce store. The user query may have " +
          "typos, natural language, budgets, or intents (e.g. 'cheap red running shoes under 2000'). " +
          "Pick matching products from the candidates, ranked best-first. " +
          "Return JSON: { ids: string[], interpreted: string } where interpreted is the corrected/understood query.",
      },
      {
        role: "user",
        content: JSON.stringify({ query, candidates: pool.map(compact) }),
      },
    ]);

    const ids = (json?.ids || []).slice(0, 12);
    const map = new Map(pool.map((p) => [p._id.toString(), p]));
    const products = ids.map((id) => map.get(id)).filter(Boolean);
    res.json({ products, interpreted: json?.interpreted || query });
  } catch (err) {
    next(err);
  }
};

// Order automation used by the AI assistant — cancels the user's most recent
// cancellable order, or files a return/refund request on their most recent
// delivered order, reusing the exact same DB logic the "My Orders" page and
// admin dashboard use, so everything stays in sync automatically.
const handleOrderAutomation = async (user, intent, reasonText) => {
  if (!user) {
    return {
      reply: "Please log in so I can pull up your order and take care of this for you. 🙂",
      orderId: null,
      productValue: 0,
    };
  }

  if (intent === "cancel") {
    const order = await findLatestCancellableOrder(user._id);
    if (!order) {
      return {
        reply:
          "I couldn't find an order of yours that's still eligible for cancellation — orders can only be cancelled before they're shipped. If it's already on its way, I can help you file a return once it's delivered instead.",
        orderId: null,
        productValue: 0,
      };
    }
    try {
      await cancelOrderCore(order, { by: "ai", reason: reasonText });
      return {
        reply: `Done! ✅ Order #${order._id
          .toString()
          .slice(-8)
          .toUpperCase()} (₹${order.totalAmount.toLocaleString(
          "en-IN"
        )}) has been cancelled and the stock released — you'll see it reflected in My Orders right away.`,
        orderId: order._id,
        productValue: order.totalAmount,
      };
    } catch (err) {
      return { reply: `⚠️ ${err.message}`, orderId: order._id, productValue: order.totalAmount };
    }
  }

  // intent === "return"
  const order = await findLatestReturnableOrder(user._id);
  if (!order) {
    return {
      reply:
        "I couldn't find a delivered order of yours that's eligible for a return/refund right now — returns can only be requested after delivery, and only once per order.",
      orderId: null,
      productValue: 0,
    };
  }
  try {
    await requestReturnCore(order, { by: "ai", reason: reasonText });
    return {
      reply: `Your return/refund request for order #${order._id
        .toString()
        .slice(-8)
        .toUpperCase()} (₹${order.totalAmount.toLocaleString(
        "en-IN"
      )}) has been created ✅ — our team will review it and you can track its status in My Orders.\n\n${RETURN_POLICY}`,
      orderId: order._id,
      productValue: order.totalAmount,
    };
  } catch (err) {
    return { reply: `⚠️ ${err.message}`, orderId: order._id, productValue: order.totalAmount };
  }
};

// POST /api/ai/chat  { messages: [{role, content}] }  -> shopping + support assistant
// Returns { reply, action, category, urgency, queryId, product, products, orderId, askFeedback }.
// The frontend executes `action` and, if askFeedback is true, shows a rating
// prompt tied to `queryId` (PATCH /api/queries/:id/feedback).
//
// Design note: the AI (when configured) is used for natural-language
// understanding and conversational tone, but NEVER trusted for facts —
// prices, order status, and return policy are always looked up / fixed on
// the backend so the assistant can't hallucinate them. Every category also
// has a rule-based fallback so the whole feature works even without an AI
// key configured.
export const chat = async (req, res, next) => {
  try {
    const { messages = [], context } = req.body;
    const lastUser =
      [...messages].reverse().find((m) => m.role === "user")?.content?.toString().trim() || "";

    if (!lastUser) {
      return res.json({ reply: "How can I help you today? 🛍️", action: { type: "none" } });
    }

    let category = classifyCategory(lastUser);
    let urgency = classifyUrgency(lastUser);
    let action = { type: "none", query: "", qty: 1 };
    let reply = "";

    const useAI = groqEnabled();

    if (useAI) {
      const sample = await Product.find().sort({ ratingsAvg: -1 }).limit(25).lean();
      const contextMsg = context?.productTitle
        ? [
            {
              role: "system",
              content:
                `The user is CURRENTLY viewing: "${context.productTitle}" (₹${context.productPrice}). ` +
                "If they say 'this/ye/ise/isko', they mean this exact product.",
            },
          ]
        : [];

      const json = await chatJSON(
        [
          {
            role: "system",
            content:
              "You are 'SN Assistant', a friendly shopping + customer-support assistant for StyleNest, an Indian e-commerce store. Prices are in INR (₹).\n\n" +
              "ALWAYS reply with a JSON object of this exact shape:\n" +
              '{ "reply": string, "action": { "type": "none"|"search"|"open_product"|"add_to_cart"|"buy_now"|"place_order"|"remove_from_cart", "query": string, "qty": number }, "category": "product_suggestion"|"price_inquiry"|"cart_action"|"order_status"|"return_refund"|"general", "urgency": "low"|"medium"|"high" }\n\n' +
              "category guide:\n" +
              "- product_suggestion: browsing / recommendations / 'suggest me something'.\n" +
              "- price_inquiry: asking the cost/price of something.\n" +
              "- cart_action: add to cart / buy now / place the existing order.\n" +
              "- order_status: asking where an order is / delivery status.\n" +
              "- return_refund: how to return, exchange, cancel, or get a refund.\n" +
              "- general: greetings, chit-chat, anything else.\n\n" +
              "urgency guide: 'high' = angry / damaged or missing item / urgent complaint. 'medium' = delayed / been waiting a while. 'low' = routine question.\n\n" +
              "action.type rules: 'search' to browse a category/keyword, 'open_product' to view ONE item, 'add_to_cart' to add an item (qty default 1), 'buy_now' to order ONE item immediately, 'place_order' to checkout the existing cart, 'remove_from_cart' to remove a named item from the cart, 'none' otherwise.\n" +
              "IMPORTANT: never invent a specific price or order status yourself in 'reply' — for price_inquiry/order_status/return_refund just keep 'reply' brief (e.g. 'Sure, checking that for you!'); the system fills in the accurate details afterwards.\n" +
              "For ANY product the user names, always set action.type to search/open_product/add_to_cart/buy_now — never say it's unavailable, the catalog search will find it.\n" +
              "Keep 'reply' short, friendly, and in the user's language (Hindi/Hinglish/English).\n\n" +
              "Example catalog items (not the full list): " +
              JSON.stringify(sample.slice(0, 12).map((p) => p.title)),
          },
          ...contextMsg,
          ...messages.slice(-8).map((m) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: String(m.content || "").slice(0, 1000),
          })),
        ],
        { temperature: 0.4, max_tokens: 900 }
      );

      const allowedActions = ["none", "search", "open_product", "add_to_cart", "buy_now", "place_order", "remove_from_cart"];
      const allowedCategories = [
        "product_suggestion",
        "price_inquiry",
        "cart_action",
        "order_status",
        "return_refund",
        "general",
      ];
      const allowedUrgency = ["low", "medium", "high"];

      if (json?.category && allowedCategories.includes(json.category)) category = json.category;
      if (json?.urgency && allowedUrgency.includes(json.urgency)) urgency = json.urgency;
      if (json?.action?.type && allowedActions.includes(json.action.type)) action = json.action;
      reply = json?.reply || "";
    }

    // Return/refund/cancellation requests are always high urgency, regardless
    // of tone — they need prompt human/automated handling either way.
    if (category === "return_refund") urgency = "high";

    // Use deterministic cart parsing for explicit requests so phrases like
    // "place order" never get misrouted to add-to-cart or buy-now actions.
    if (category === "cart_action") {
      const explicitAction = extractCartAction(lastUser);
      if (explicitAction?.type) {
        action = explicitAction;
      }
    }

    // Ground each category in real data / fixed policy — this overrides
    // whatever the AI guessed for reply text (but action routing above stays).
    let product = null;
    let products;
    let orderId = null;
    let relatedProductValue = 0;

    if (category === "price_inquiry") {
      product = await findProductByText(action.query || lastUser);
      reply = priceReply(product);
      relatedProductValue = product?.price || 0;
      action = { type: "none", query: "", qty: 1 };
    } else if (category === "product_suggestion") {
      const s = await suggestionReply(action.query || lastUser);
      reply = s.reply;
      products = s.products;
      relatedProductValue = s.products?.[0]?.price || 0;
      if (action.type === "none") action = { type: "none", query: "", qty: 1 };
    } else if (category === "order_status") {
      const s = await orderStatusReply(req.user);
      reply = s.reply;
      orderId = s.orderId;
      action = { type: "none", query: "", qty: 1 };
    } else if (category === "return_refund") {
      // Fully automated: cancels (if before shipping) or files a return
      // request (if delivered) directly against the DB — no manual
      // dashboard step required. Falls back to policy text if neither
      // applies (e.g. guest, or no eligible order).
      const intent = classifyReturnIntent(lastUser);
      const auto = await handleOrderAutomation(req.user, intent, lastUser);
      reply = auto.reply;
      orderId = auto.orderId;
      relatedProductValue = auto.productValue;
      action = { type: "none", query: "", qty: 1 };
    } else if (category === "cart_action") {
      // Backfill the action if the AI didn't supply a usable one (or AI is off).
      if (!action.query || !["add_to_cart", "buy_now", "place_order", "remove_from_cart"].includes(action.type)) {
        action = extractCartAction(lastUser);
      }
      if (!reply) {
        reply =
          action.type === "buy_now"
            ? `Sure! Getting "${action.query}" ready to order 🛒`
            : action.type === "place_order"
            ? "Sure! Taking you to checkout with your current cart. 🛒"
            : action.type === "remove_from_cart"
            ? `Removing "${action.query}" from your cart. 🛒`
            : `Adding "${action.query}" to your cart. 🛒`;
      }
    } else if (!reply) {
      reply =
        "Hi! I'm ShopZone Assistant — I can help you find products, compare prices, add items to your cart, track orders, or handle cancellations & returns.";
    }

    // Ask for feedback after every genuinely-answered query (skip bare greetings).
    const isBareGreeting =
      /^(hi|hello|hey|namaste|yo|sup)[!.\s]*$/i.test(lastUser) && lastUser.split(/\s+/).length <= 2;
    const askFeedback = !isBareGreeting;
    let finalReply = reply;
    if (askFeedback) {
      finalReply += "\n\n—\nWas this helpful? Please rate your experience below. ⭐";
    }

    // Log every query for the "Customer Queries" dashboard section.
    let queryId = null;
    const priority = computePriority(urgency, relatedProductValue);
    try {
      const customerId = req.user?.customerId || (req.user ? req.user._id.toString() : "GUEST");
      const customerEmail = req.user?.email || "guest@shopzone.com";
      const saved = await Query.create({
        userId: req.user?._id,
        customerId,
        customerEmail,
        customerName: req.user?.name || "Guest",
        question: lastUser,
        answer: reply, // stored without the feedback footer, for a clean dashboard read
        category,
        urgency,
        priority,
        relatedProductValue,
        relatedOrderId: orderId || undefined,
        status: askFeedback ? "feedback_requested" : "answered",
      });
      queryId = saved._id;
    } catch {
      // Query logging must never break the chat experience.
    }

    res.json({
      reply: finalReply,
      action,
      category,
      urgency,
      priority,
      queryId,
      product,
      products,
      orderId,
      askFeedback,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/ai/describe  { title, category, brand, keywords }  -> auto product description (seller)
export const generateDescription = async (req, res, next) => {
  try {
    const { title, category, brand, keywords } = req.body;
    if (!title) return res.status(400).json({ message: "Product title is required." });

    if (!groqEnabled()) {
      const brandLabel = brand ? ` from ${brand}` : "";
      const kwText = keywords
        ? ` Featuring ${String(keywords)
            .split(",")
            .map((k) => k.trim())
            .filter(Boolean)
            .slice(0, 4)
            .join(", ")}.`
        : "";
      const fallback = `${title}${brandLabel} delivers reliable everyday performance in ${
        category || "our store"
      }.${kwText} Built with durable materials, quality-checked before dispatch, and backed by fast delivery and easy 7-day returns.`;
      return res.json({ description: fallback });
    }

    const reply = await chatComplete(
      [
        {
          role: "system",
          content:
            "You write compelling, concise e-commerce product descriptions (60-90 words). " +
            "Highlight benefits and key features. Use a clean, trustworthy tone. No markdown headings.",
        },
        {
          role: "user",
          content: `Write a product description for:\nTitle: ${title}\nCategory: ${category || "-"}\nBrand: ${brand || "-"}\nKeywords: ${keywords || "-"}`,
        },
      ],
      { temperature: 0.8, max_tokens: 1200 }
    );

    res.json({ description: reply });
  } catch (err) {
    next(err);
  }
};

// Exported pure helpers covered by unit tests
export {
  classifyCategory,
  classifyUrgency,
  computePriority,
  extractCartAction,
  inferRequestedCategory,
  RETURN_POLICY,
};
