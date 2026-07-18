import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FaRobot, FaTimes, FaPaperPlane, FaStar, FaShoppingCart, FaTruck } from "react-icons/fa";
import client from "../api/client";
import { useCart } from "../store/cartStore";
import { useAuth } from "../store/authStore";

const SUGGESTIONS = [
  "Suggest me some products",
  "Price of wireless headphones",
  "Add a yoga mat to cart",
  "Where is my order?",
  "How do I return an item?",
];

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

// Small 1-5 star rating + optional comment, shown under a resolved query.
// Submits to PATCH /api/queries/:id/feedback and never re-shows once submitted.
function FeedbackWidget({ queryId, onDone }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [showComment, setShowComment] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const submit = async (r) => {
    const finalRating = r || rating;
    if (!finalRating || submitting) return;
    setSubmitting(true);
    try {
      await client.patch(`/queries/${queryId}/feedback`, { rating: finalRating, comment });
      setSubmitted(true);
      onDone?.();
    } catch {
      /* ignore — feedback is best-effort */
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <p className="mt-1.5 text-[11px] font-medium text-green-600">
        🙏 Thanks for your feedback!
      </p>
    );
  }

  return (
    <div className="mt-1.5 rounded-lg border border-slate-100 bg-slate-50 p-2">
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={submitting}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => {
              setRating(n);
              setShowComment(true);
            }}
            className="text-sm"
            aria-label={`Rate ${n} star`}
          >
            <FaStar className={(hover || rating) >= n ? "text-amber-400" : "text-slate-300"} />
          </button>
        ))}
        {rating > 0 && !showComment && (
          <button
            type="button"
            onClick={() => submit()}
            disabled={submitting}
            className="ml-2 text-[11px] font-semibold text-brand"
          >
            Submit
          </button>
        )}
      </div>
      {showComment && (
        <div className="mt-1.5 flex gap-1.5">
          <input
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add a comment (optional)"
            className="flex-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] outline-none focus:border-brand"
          />
          <button
            type="button"
            onClick={() => submit()}
            disabled={submitting}
            className="rounded-md bg-brand px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-60"
          >
            {submitting ? "…" : "Send"}
          </button>
        </div>
      )}
    </div>
  );
}

// Agentic AI shopping + support assistant — can search, open products, add to
// cart, place orders, check prices, look up order status, explain returns,
// and collect a feedback rating after every resolved query.
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I'm SN Assistant 🤖 I can suggest products, check prices, add items to your cart, place orders, track your order status, or explain returns & refunds. Just ask!",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [addr, setAddr] = useState({ line1: "", city: "", state: "", pincode: "", phone: "" });
  const [addrErrors, setAddrErrors] = useState({});
  const bottomRef = useRef(null);

  const [currentProduct, setCurrentProduct] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { items, addToCart, removeFromCart, clearCart, total } = useCart();
  const user = useAuth((s) => s.user);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, ordering]);

  // Track the product the user is currently viewing (for "order this" commands)
  useEffect(() => {
    const m = location.pathname.match(/^\/product\/(.+)$/);
    if (m) {
      client
        .get(`/products/${m[1]}`)
        .then((r) => setCurrentProduct(r.data.product))
        .catch(() => setCurrentProduct(null));
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCurrentProduct(null);
    }
  }, [location.pathname]);

  // Prefill saved address when starting an order
  useEffect(() => {
    if (ordering && user?.addresses?.[0]) {
      const a = user.addresses[0];
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAddr({
        line1: a.line1 || "",
        city: a.city || "",
        state: a.state || "",
        pincode: a.pincode || "",
        phone: a.phone || "",
      });
    }
  }, [ordering, user]);

  const pushBot = (content, extra = {}) =>
    setMessages((m) => [...m, { role: "assistant", content, ...extra }]);

  // Resolve a product from a query. Falls back to the currently-viewed product
  // for "this/ye/ise" type references, then AI search, then plain text search.
  const resolveProduct = async (query) => {
    const q = (query || "").toLowerCase().trim();
    const refersToCurrent =
      !q || /\b(this|current|ye|yeh|ise|isko|iska|wahi|yahi|same|open)\b/.test(q);
    if (currentProduct && refersToCurrent) return currentProduct;

    try {
      const { data } = await client.post("/ai/search", { query });
      if (data.products?.[0]) return data.products[0];
    } catch {
      /* ignore */
    }
    try {
      const { data } = await client.get("/products", { params: { q: query, limit: 1 } });
      if (data.products?.[0]) return data.products[0];
    } catch {
      /* ignore */
    }
    return currentProduct || null;
  };

  const startOrder = () => {
    if (!user) {
      pushBot("Please log in to place an order. 🙂");
      return false;
    }
    setOrdering(true);
    return true;
  };

  // Execute the action the assistant decided on
  const runAction = async (action) => {
    if (!action || action.type === "none") return;

    if (action.type === "search") {
      navigate(`/search?q=${encodeURIComponent(action.query || "")}`);
      setOpen(false);
      return;
    }

    if (action.type === "open_product") {
      const p = await resolveProduct(action.query);
      if (p) {
        navigate(`/product/${p._id}`);
        setOpen(false);
      } else {
        pushBot("Hmm, I couldn't find that product 😕 — try something else?");
      }
      return;
    }

    if (action.type === "add_to_cart") {
      const p = await resolveProduct(action.query);
      if (p) {
        addToCart(p, Math.max(1, Number(action.qty) || 1));
        pushBot(`✅ Added "${p.title}" (${inr(p.price)}) to your cart.`);
      } else {
        pushBot("I couldn't find that product to add 😕");
      }
      return;
    }

    if (action.type === "remove_from_cart") {
      const target = (action.query || "").trim().toLowerCase();
      let item = null;
      if (target) {
        const resolved = await resolveProduct(action.query);
        if (resolved) item = items.find((i) => i.productId === resolved._id);
        if (!item) {
          item = items.find(
            (i) => i.title.toLowerCase().includes(target) || target.includes(i.title.toLowerCase())
          );
        }
      }
      if (!item && items.length === 1) item = items[0];
      if (!item) {
        pushBot("I couldn't find that item in your cart right now 😕");
        return;
      }
      const toRemove = Math.max(1, Number(action.qty) || 1);
      const remaining = removeFromCart(item.productId, toRemove);
      if (remaining > 0) {
        pushBot(
          `🗑️ Removed ${toRemove} piece${toRemove > 1 ? "s" : ""} of "${item.title}" — ${remaining} remaining in your cart.`
        );
      } else {
        pushBot(`🗑️ Removed "${item.title}" from your cart.`);
      }
      return;
    }

    // Buy one specific product right now: add it + open the address form
    if (action.type === "buy_now") {
      const p = await resolveProduct(action.query);
      if (!p) {
        pushBot("I couldn't find that product to order 😕");
        return;
      }
      addToCart(p, Math.max(1, Number(action.qty) || 1));
      pushBot(`🛒 "${p.title}" added to cart. Please fill in the delivery address below 👇`);
      startOrder();
      return;
    }

    if (action.type === "place_order") {
      if (!user) {
        pushBot("Please log in to place an order. 🙂");
        return;
      }
      if (items.length === 0) {
        pushBot("Your cart is empty — add a few products first or tell me what you want to buy.");
        return;
      }
      pushBot(`🛒 I found ${items.length} item${items.length > 1 ? "s" : ""} in your cart. I’m opening checkout so you can confirm the address, payment, and order.`);
      navigate("/checkout");
      setOpen(false);
      return;
    }
  };

  const send = async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;

    const next = [...messages, { role: "user", content: msg }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const context = currentProduct
        ? {
            productId: currentProduct._id,
            productTitle: currentProduct.title,
            productPrice: currentProduct.price,
          }
        : undefined;
      const { data } = await client.post("/ai/chat", { messages: next, context });
      setMessages([
        ...next,
        {
          role: "assistant",
          content: data.reply,
          queryId: data.queryId,
          askFeedback: data.askFeedback,
          product: data.product,
          products: data.products,
          orderId: data.orderId,
          category: data.category,
          urgency: data.urgency,
        },
      ]);
      await runAction(data.action);
    } catch (err) {
      setMessages([...next, { role: "assistant", content: `⚠️ ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const phoneValid = (phone) => /^\d{10}$/.test(phone);
  const pincodeValid = (pincode) => /^\d{6}$/.test(pincode);

  const placeOrder = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!phoneValid(addr.phone)) {
      errs.phone = "Invalid number — enter a valid 10-digit phone number.";
    }
    if (!pincodeValid(addr.pincode)) {
      errs.pincode = "Invalid pincode — enter exactly 6 digits.";
    }
    if (Object.keys(errs).length > 0) {
      setAddrErrors(errs);
      return;
    }
    setAddrErrors({});
    setPlacing(true);
    try {
      const { data } = await client.post("/orders", {
        items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
        shippingAddress: addr,
      });
      clearCart();
      setOrdering(false);
      pushBot(
        `🎉 Order placed successfully! Order #${data.order._id
          .slice(-8)
          .toUpperCase()} • Total ₹${data.order.totalAmount.toLocaleString("en-IN")} (Cash on Delivery).`
      );
      navigate(`/order-success/${data.order._id}`);
      setOpen(false);
    } catch (err) {
      pushBot(`⚠️ ${err.message}`);
    } finally {
      setPlacing(false);
    }
  };

  const field = (name, placeholder, props = {}) => (
    <input
      required
      value={addr[name]}
      onChange={(e) => setAddr({ ...addr, [name]: e.target.value })}
      placeholder={placeholder}
      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-brand"
      {...props}
    />
  );

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-brand text-white shadow-lg shadow-brand/30"
        aria-label="AI assistant"
      >
        {open ? <FaTimes size={20} /> : <FaRobot size={22} />}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-5 z-50 flex h-120 w-88 max-w-[90vw] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center gap-2 bg-brand px-4 py-3 text-white">
              <FaRobot />
              <div>
                <p className="text-sm font-semibold leading-tight">SN Assistant</p>
                <p className="text-[11px] opacity-80">Shopping + support, all in one chat</p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] ${m.role === "user" ? "" : "w-full"}`}>
                    <div
                      className={`whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                        m.role === "user"
                          ? "rounded-br-sm bg-brand text-white"
                          : "rounded-bl-sm bg-white text-slate-700 shadow-sm"
                      }`}
                    >
                      {m.content}
                    </div>

                    {/* Suggested product cards */}
                    {m.products?.length > 0 && (
                      <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1">
                        {m.products.map((p) => (
                          <div
                            key={p._id}
                            className="w-28 shrink-0 rounded-lg border border-slate-100 bg-white p-1.5 shadow-sm"
                          >
                            <img
                              src={p.images?.[0]}
                              alt=""
                              onClick={() => {
                                navigate(`/product/${p._id}`);
                                setOpen(false);
                              }}
                              className="h-16 w-full cursor-pointer rounded-md object-cover"
                            />
                            <p className="mt-1 truncate text-[11px] font-medium text-slate-700">{p.title}</p>
                            <p className="text-[11px] font-bold text-slate-900">{inr(p.price)}</p>
                            <button
                              onClick={() => {
                                addToCart(p, 1);
                                pushBot(`✅ Added "${p.title}" (${inr(p.price)}) to your cart.`);
                              }}
                              className="mt-1 flex w-full items-center justify-center gap-1 rounded-md bg-brand py-1 text-[10px] font-semibold text-white hover:bg-brand-dark"
                            >
                              <FaShoppingCart size={9} /> Add
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Single grounded product card (price inquiries) */}
                    {m.product && (
                      <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-100 bg-white p-2 shadow-sm">
                        <img src={m.product.images?.[0]} alt="" className="h-10 w-10 rounded-md object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-slate-700">{m.product.title}</p>
                          <p className="text-xs font-bold text-slate-900">{inr(m.product.price)}</p>
                        </div>
                        <button
                          onClick={() => {
                            addToCart(m.product, 1);
                            pushBot(`✅ Added "${m.product.title}" (${inr(m.product.price)}) to your cart.`);
                          }}
                          className="shrink-0 rounded-md bg-brand px-2 py-1 text-[10px] font-semibold text-white hover:bg-brand-dark"
                        >
                          Add to cart
                        </button>
                      </div>
                    )}

                    {/* Order status → link to full tracking */}
                    {m.orderId && (
                      <button
                        onClick={() => {
                          navigate(`/order/${m.orderId}`);
                          setOpen(false);
                        }}
                        className="mt-1.5 flex items-center gap-1.5 rounded-lg border border-brand/30 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand shadow-sm hover:bg-brand/5"
                      >
                        <FaTruck size={11} /> Track this order
                      </button>
                    )}

                    {/* Feedback prompt after a resolved query */}
                    {m.askFeedback && m.queryId && <FeedbackWidget queryId={m.queryId} />}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-sm text-slate-400 shadow-sm">
                    typing…
                  </div>
                </div>
              )}

              {/* Inline address form for placing an order */}
              {ordering && (
                <form onSubmit={placeOrder} className="rounded-xl border border-brand/30 bg-white p-3 shadow-sm">
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    📦 Delivery address ({items.length} item{items.length > 1 ? "s" : ""} • ₹
                    {total().toLocaleString("en-IN")} COD)
                  </p>
                  <div className="space-y-2">
                    {field("line1", "Address (house, street, area)")}
                    <div className="grid grid-cols-2 gap-2">
                      {field("city", "City")}
                      {field("state", "State")}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <input
                          required
                          value={addr.pincode}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                            setAddr({ ...addr, pincode: digits });
                            if (addrErrors.pincode) setAddrErrors({});
                          }}
                          placeholder="Pincode"
                          maxLength={6}
                          inputMode="numeric"
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:border-brand ${
                            addrErrors.pincode ? "border-red-400" : "border-slate-200"
                          }`}
                        />
                        {addrErrors.pincode && <p className="mt-1 text-[11px] text-red-500">{addrErrors.pincode}</p>}
                      </div>
                      <div>
                        <input
                          required
                          inputMode="numeric"
                          maxLength={10}
                          value={addr.phone}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                            setAddr({ ...addr, phone: digits });
                            if (addrErrors.phone) setAddrErrors({});
                          }}
                          placeholder="Phone (10 digits)"
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:border-brand ${
                            addrErrors.phone ? "border-red-400" : "border-slate-200"
                          }`}
                        />
                      </div>
                    </div>
                    {addrErrors.phone && <p className="text-[11px] text-red-500">{addrErrors.phone}</p>}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button
                      disabled={placing}
                      className="flex-1 rounded-lg bg-brand py-1.5 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                    >
                      {placing ? "Placing…" : "Confirm Order"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrdering(false)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Quick suggestions (only at the start) */}
              {messages.length === 1 && !loading && (
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-full border border-brand/30 bg-white px-3 py-1 text-xs text-brand hover:bg-brand/5"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex items-center gap-2 border-t border-slate-100 p-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask or command SN Assistant…"
                className="flex-1 rounded-lg bg-slate-100 px-3 py-2 text-sm outline-none focus:bg-slate-50"
              />
              <button
                type="submit"
                disabled={loading}
                className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white disabled:opacity-50"
              >
                <FaPaperPlane size={14} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
