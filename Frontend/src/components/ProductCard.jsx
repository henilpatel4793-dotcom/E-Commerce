import { Link } from "react-router-dom";
import { FaHeart, FaRegHeart, FaCheck } from "react-icons/fa";
import toast from "react-hot-toast";
import Rating from "./Rating";
import ProductImage from "./ProductImage";
import { useCart } from "../store/cartStore";
import { useAuth } from "../store/authStore";
import { useWishlist } from "../store/wishlistStore";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

export default function ProductCard({ product, onWishlistChange }) {
  const addToCart = useCart((s) => s.addToCart);
  const user = useAuth((s) => s.user);
  const { has, toggle } = useWishlist();
  const wishlisted = has(product._id);

  const discount =
    product.discountPct ||
    (product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0);

  const inStock = product.stockQuantity > 0;
  const lowStock = inStock && product.stockQuantity <= 8;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!inStock) return toast.error("Currently unavailable");
    addToCart(product, 1);
    toast.success("Added to Cart");
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    if (!user) return toast.error("Please sign in to save items");
    try {
      await toggle(product._id);
      toast.success(wishlisted ? "Removed from Wish List" : "Added to Wish List");
      onWishlistChange?.(product._id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="group flex flex-col rounded-md border border-slate-200 bg-white p-3.5 transition hover:shadow-md">
      <Link to={`/product/${product._id}`} className="flex flex-1 flex-col">
        {/* Square image container */}
        <div className="relative aspect-square overflow-hidden rounded bg-slate-50">
          <ProductImage
            src={product.images?.[0]}
            alt={product.title}
            category={product.category}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-103"
          />

          <button
            type="button"
            onClick={handleWishlist}
            aria-label="Toggle wishlist"
            className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-slate-600 shadow-xs transition hover:text-red-500"
          >
            {wishlisted ? <FaHeart className="text-red-500" /> : <FaRegHeart />}
          </button>

          {product.ratingsAvg >= 4.6 && product.ratingsCount >= 50 && (
            <span className="absolute left-0 top-2 rounded-r bg-subnav px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              Best Seller
            </span>
          )}
        </div>

        {/* Product details */}
        <div className="mt-3 flex flex-1 flex-col">
          {product.brand && (
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {product.brand}
            </span>
          )}
          <h3 className="mt-0.5 line-clamp-2 text-sm font-medium leading-snug text-slate-900 group-hover:text-link">
            {product.title}
          </h3>

          {/* Ratings */}
          <div className="mt-1.5">
            <Rating value={product.ratingsAvg || 0} count={product.ratingsCount || 0} size="text-xs" />
          </div>

          {/* Deal badge */}
          {discount >= 20 && (
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="rounded-xs bg-deal px-1.5 py-0.5 text-[11px] font-bold text-white">
                {discount}% off
              </span>
              <span className="text-[11px] font-bold text-deal">Limited time deal</span>
            </div>
          )}

          {/* Price row */}
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-slate-900">{inr(product.price)}</span>
            {product.mrp > product.price && (
              <span className="text-xs text-slate-500">
                M.R.P: <span className="line-through">{inr(product.mrp)}</span>
              </span>
            )}
          </div>

          {/* Delivery & stock info */}
          {product.price >= 499 ? (
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
              <FaCheck className="text-accent" size={10} />
              <span className="font-semibold text-slate-800">FREE Delivery</span> by ShopZone
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-500">FREE Delivery over ₹499</p>
          )}

          {lowStock && (
            <p className="mt-0.5 text-xs font-medium text-red-700">
              Only {product.stockQuantity} left in stock
            </p>
          )}
          {!inStock && (
            <p className="mt-0.5 text-xs font-semibold text-red-600">Currently unavailable</p>
          )}
        </div>
      </Link>

      {/* Add to Cart CTA */}
      <button
        type="button"
        onClick={handleAdd}
        disabled={!inStock}
        className="mt-3 w-full rounded-full bg-cta-yellow py-1.5 text-xs font-semibold text-slate-900 shadow-2xs transition hover:bg-cta-yellow-hover disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
      >
        {inStock ? "Add to Cart" : "Out of Stock"}
      </button>
    </div>
  );
}
