import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FaTrash, FaShoppingBag, FaArrowRight } from "react-icons/fa";
import { useCart } from "../store/cartStore";
import { useAuth } from "../store/authStore";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

export default function Cart() {
  const { items, updateQty, removeFromCart, total } = useCart();
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();
  const subtotal = total();
  const shipping = subtotal > 499 || subtotal === 0 ? 0 : 49;

  const goCheckout = () => {
    if (!user) return navigate("/login", { state: { from: { pathname: "/checkout" } } });
    navigate("/checkout");
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <FaShoppingBag className="mx-auto text-5xl text-slate-300" />
        <h2 className="mt-4 text-xl font-bold text-slate-700">Your cart is empty</h2>
        <p className="mt-1 text-slate-400">Add some products to get started.</p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark"
        >
          Browse Products <FaArrowRight />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800">Shopping Cart</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        {/* Items */}
        <div className="space-y-3 lg:col-span-2">
          <AnimatePresence>
            {items.map((it) => (
              <motion.div
                key={it.productId}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex gap-4 rounded-xl bg-white p-4 shadow-sm"
              >
                <Link to={`/product/${it.productId}`}>
                  <img
                    src={it.image}
                    alt={it.title}
                    className="h-24 w-24 rounded-lg object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col">
                  <Link
                    to={`/product/${it.productId}`}
                    className="font-semibold text-slate-800 hover:text-brand"
                  >
                    {it.title}
                  </Link>
                  <span className="text-lg font-bold text-slate-900">{inr(it.price)}</span>
                  <div className="mt-auto flex items-center gap-3">
                    <div className="flex items-center rounded-lg border border-slate-200">
                      <button
                        onClick={() => updateQty(it.productId, it.qty - 1)}
                        className="px-3 py-1 text-slate-500 hover:text-brand"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{it.qty}</span>
                      <button
                        onClick={() => updateQty(it.productId, it.qty + 1)}
                        className="px-3 py-1 text-slate-500 hover:text-brand"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromCart(it.productId)}
                      className="flex items-center gap-1 text-sm text-red-500 hover:text-red-600"
                    >
                      <FaTrash size={12} /> Remove
                    </button>
                  </div>
                </div>
                <div className="text-right font-bold text-slate-900">
                  {inr(it.price * it.qty)}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Summary */}
        <div className="h-fit rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800">Order Summary</h2>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{inr(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span>{shipping === 0 ? "FREE" : inr(shipping)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
              <span>Total</span>
              <span>{inr(subtotal + shipping)}</span>
            </div>
          </div>
          <button
            onClick={goCheckout}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-3 font-semibold text-white hover:bg-brand-dark"
          >
            Proceed to Checkout <FaArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}
