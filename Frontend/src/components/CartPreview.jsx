import { Link } from "react-router-dom";
import { FaShoppingCart, FaArrowRight } from "react-icons/fa";
import { useCart } from "../store/cartStore";
import ProductImage from "./ProductImage";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

export default function CartPreview() {
  const { items, total } = useCart();
  const count = items.reduce((n, i) => n + i.qty, 0);
  const subtotal = total();

  return (
    <div className="group relative">
      <Link
        to="/cart"
        className="flex items-end gap-1.5 rounded border border-transparent px-2.5 py-1.5 text-white hover:border-white"
        aria-label="Shopping Cart"
      >
        <span className="relative flex items-center">
          <FaShoppingCart size={24} />
          <span className=" -top-2 -right-2 absolute grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs font-extrabold text-brand">
            {count}
          </span>
        </span>
        <span className="hidden text-xs font-bold sm:inline">Cart</span>
      </Link>

      {/* Hover mini-cart (desktop) */}
      <div className="invisible absolute right-0 top-full z-50 mt-1 hidden w-80 origin-top-right scale-95 rounded-lg border border-slate-200 bg-white p-4 text-slate-900 opacity-0 shadow-2xl transition-all group-hover:visible group-hover:scale-100 group-hover:opacity-100 md:block">
        {items.length === 0 ? (
          <div className="py-5 text-center">
            <p className="text-sm font-medium text-slate-600">Your ShopZone Cart is empty</p>
            <Link to="/products?sort=discount" className="mt-1 inline-block text-xs font-medium text-link hover:underline">
              Shop Today&apos;s Deals
            </Link>
          </div>
        ) : (
          <>
            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {items.map((i) => (
                <Link
                  key={i.productId}
                  to={`/product/${i.productId}`}
                  className="flex items-center gap-2.5 rounded p-1 hover:bg-slate-50"
                >
                  <ProductImage
                    src={i.image}
                    alt={i.title}
                    className="h-11 w-11 shrink-0 rounded border border-slate-100 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-800">{i.title}</p>
                    <p className="text-xs text-slate-500">
                      Qty {i.qty} × {inr(i.price)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-900">
                    {inr(i.price * i.qty)}
                  </span>
                </Link>
              ))}
            </div>
            <div className="mt-3 flex justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-slate-900">
              <span>Subtotal ({count} item{count === 1 ? "" : "s"}):</span>
              <span>{inr(subtotal)}</span>
            </div>
            <Link
              to="/cart"
              className="mt-3 flex items-center justify-center gap-2 rounded-full bg-cta-yellow py-2 text-xs font-semibold text-slate-900 shadow-xs hover:bg-cta-yellow-hover"
            >
              Go to Cart <FaArrowRight size={11} />
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
