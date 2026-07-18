import { Link } from "react-router-dom";
import { FaShoppingCart, FaArrowRight } from "react-icons/fa";
import { useCart } from "../store/cartStore";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

// Cart icon with live count badge, subtotal text, and a hover mini-cart preview.
export default function CartPreview() {
  const { items, total } = useCart();
  const count = items.reduce((n, i) => n + i.qty, 0);
  const subtotal = total();

  return (
    <div className="group relative">
      <Link
        to="/cart"
        className="flex items-center gap-2 rounded-lg px-2 py-2 text-slate-600 hover:bg-slate-100"
        aria-label="cart"
      >
        <span className="relative grid h-6 w-6 place-items-center">
          <FaShoppingCart />
          {count > 0 && (
            <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs font-bold text-brand">
              {count}
            </span>
          )}
        </span>
        {subtotal > 0 && (
          <span className="hidden text-sm font-semibold text-slate-700 lg:block">
            {inr(subtotal)}
          </span>
        )}
      </Link>

      {/* Hover mini-cart (desktop only) */}
      <div className="invisible absolute right-0 top-full z-50 mt-1 hidden w-72 origin-top-right scale-95 rounded-xl border border-slate-100 bg-white p-3 opacity-0 shadow-xl transition-all group-hover:visible group-hover:scale-100 group-hover:opacity-100 md:block">
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">Your cart is empty</p>
        ) : (
          <>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {items.map((i) => (
                <div key={i.productId} className="flex items-center gap-2">
                  <img src={i.image} alt="" className="h-10 w-10 rounded object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-700">{i.title}</p>
                    <p className="text-xs text-slate-400">
                      {i.qty} × {inr(i.price)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-800">
                    {inr(i.price * i.qty)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 text-sm font-bold text-slate-900">
              <span>Subtotal</span>
              <span>{inr(subtotal)}</span>
            </div>
            <Link
              to="/cart"
              className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-brand py-2 text-sm font-semibold text-white hover:bg-brand-dark"
            >
              Go to Cart <FaArrowRight size={12} />
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
