import { Link, useNavigate } from "react-router-dom";
import { FaCheckCircle, FaShoppingCart } from "react-icons/fa";
import { useCart } from "../store/cartStore";
import { useAuth } from "../store/authStore";
import ProductImage from "../components/ProductImage";
import RecentlyViewed from "../components/RecentlyViewed";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

export default function Cart() {
  const {
    items,
    savedItems,
    updateQty,
    removeFromCart,
    saveForLater,
    moveToCart,
    removeSaved,
    total,
    savings,
  } = useCart();
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();

  const subtotal = total();
  const itemCount = items.reduce((n, i) => n + i.qty, 0);
  const mrpSavings = savings();
  const freeShipRemaining = Math.max(0, 500 - subtotal);

  const goCheckout = () => {
    if (!user) return navigate("/login", { state: { from: { pathname: "/checkout" } } });
    navigate("/checkout");
  };

  return (
    <div className="pb-8">
      <div className="mx-auto max-w-[1440px] px-3 py-5 sm:px-4">
        {items.length === 0 ? (
          <div className="rounded-md bg-white p-8 shadow-xs">
            <div className="flex flex-col items-center py-8 text-center">
              <FaShoppingCart className="text-5xl text-slate-300" />
              <h1 className="mt-4 text-2xl font-bold text-slate-900">
                Your ShopZone Cart is empty
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Check Today&apos;s Deals or continue shopping across 28+ departments.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  to="/products?sort=discount&minDiscount=20"
                  className="rounded-full bg-cta-yellow px-6 py-2.5 text-sm font-semibold text-slate-900 hover:bg-cta-yellow-hover"
                >
                  Shop Today&apos;s Deals
                </Link>
                {!user && (
                  <Link
                    to="/login"
                    className="rounded-full border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Sign in to your account
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Shopping Cart Items */}
            <div className="rounded-md bg-white p-4 shadow-xs sm:p-6 lg:col-span-9">
              <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
                <h1 className="text-2xl font-semibold text-slate-900">Shopping Cart</h1>
                <span className="hidden text-xs text-slate-500 sm:inline">Price</span>
              </div>

              <div className="divide-y divide-slate-200">
                {items.map((it) => (
                  <div key={it.productId} className="flex flex-col gap-4 py-4 sm:flex-row">
                    <Link to={`/product/${it.productId}`} className="shrink-0">
                      <ProductImage
                        src={it.image}
                        alt={it.title}
                        className="h-28 w-28 rounded border border-slate-100 object-cover sm:h-32 sm:w-32"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col">
                      <Link
                        to={`/product/${it.productId}`}
                        className="text-base font-medium text-slate-900 hover:text-link"
                      >
                        {it.title}
                      </Link>
                      {it.brand && (
                        <span className="text-xs text-slate-500">by {it.brand}</span>
                      )}
                      <span className="mt-1 text-xs font-semibold text-[#007600]">In stock</span>
                      {it.price >= 499 && (
                        <span className="text-xs text-slate-500">Eligible for FREE Shipping</span>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                        <div className="flex items-center overflow-hidden rounded-full border border-slate-300 bg-slate-50">
                          <button
                            type="button"
                            onClick={() => updateQty(it.productId, it.qty - 1)}
                            className="px-3 py-1 font-bold text-slate-700 hover:bg-slate-200"
                          >
                            −
                          </button>
                          <span className="min-w-8 bg-white px-2 py-1 text-center font-semibold">
                            {it.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(it.productId, it.qty + 1)}
                            className="px-3 py-1 font-bold text-slate-700 hover:bg-slate-200"
                          >
                            +
                          </button>
                        </div>

                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(it.productId)}
                          className="font-medium text-link hover:underline"
                        >
                          Delete
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => saveForLater(it.productId)}
                          className="font-medium text-link hover:underline"
                        >
                          Save for later
                        </button>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-lg font-bold text-slate-900">
                        {inr(it.price * it.qty)}
                      </p>
                      {it.mrp > it.price && (
                        <p className="text-xs text-slate-400 line-through">
                          {inr(it.mrp * it.qty)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-3 text-right text-base text-slate-900">
                Subtotal ({itemCount} item{itemCount === 1 ? "" : "s"}):{" "}
                <span className="font-bold">{inr(subtotal)}</span>
              </div>
            </div>

            {/* Right: Proceed to Buy Box */}
            <div className="h-fit rounded-md bg-white p-5 shadow-xs lg:col-span-3">
              {/* Free shipping progress */}
              {freeShipRemaining === 0 ? (
                <div className="mb-4 flex items-start gap-2 text-xs text-[#007600]">
                  <FaCheckCircle className="mt-0.5 shrink-0" size={14} />
                  <p>
                    <strong>Your order is eligible for FREE Delivery.</strong> Choose FREE
                    Delivery at checkout.
                  </p>
                </div>
              ) : (
                <div className="mb-4">
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-[#007600]"
                      style={{ width: `${Math.min(100, Math.round((subtotal / 500) * 100))}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">
                    Add <strong className="text-slate-900">{inr(freeShipRemaining)}</strong> of
                    eligible items to qualify for FREE Delivery.
                  </p>
                </div>
              )}

              <p className="text-lg text-slate-900">
                Subtotal ({itemCount} item{itemCount === 1 ? "" : "s"}):{" "}
                <strong className="font-bold">{inr(subtotal)}</strong>
              </p>

              {mrpSavings > 0 && (
                <p className="mt-1 text-xs font-medium text-[#007600]">
                  You save {inr(mrpSavings)} on M.R.P.
                </p>
              )}

              <button
                type="button"
                onClick={goCheckout}
                className="mt-4 w-full rounded-full bg-cta-yellow py-2.5 text-sm font-semibold text-slate-900 shadow-2xs hover:bg-cta-yellow-hover"
              >
                Proceed to Buy
              </button>
            </div>
          </div>
        )}

        {/* Saved for Later Section */}
        {savedItems.length > 0 && (
          <div className="mt-6 rounded-md bg-white p-4 shadow-xs sm:p-6">
            <h2 className="border-b border-slate-200 pb-3 text-lg font-bold text-slate-900">
              Saved for later ({savedItems.length} item{savedItems.length === 1 ? "" : "s"})
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {savedItems.map((s) => (
                <div
                  key={s.productId}
                  className="flex flex-col rounded border border-slate-200 p-3"
                >
                  <Link to={`/product/${s.productId}`}>
                    <ProductImage
                      src={s.image}
                      alt={s.title}
                      className="aspect-square w-full rounded object-cover"
                    />
                    <p className="mt-2 line-clamp-2 text-xs font-medium text-slate-800 hover:text-link">
                      {s.title}
                    </p>
                  </Link>
                  <p className="mt-1 text-sm font-bold text-slate-900">{inr(s.price)}</p>
                  <button
                    type="button"
                    onClick={() => moveToCart(s.productId)}
                    className="mt-auto rounded-full border border-slate-300 bg-white py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Move to cart
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSaved(s.productId)}
                    className="mt-1.5 text-xs text-link hover:underline"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <RecentlyViewed />
    </div>
  );
}
