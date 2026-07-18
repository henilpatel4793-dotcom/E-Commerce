import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FaCartPlus, FaHeart, FaRegHeart } from "react-icons/fa";
import toast from "react-hot-toast";
import Rating from "./Rating";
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
    product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const handleAdd = (e) => {
    e.preventDefault();
    if (product.stockQuantity <= 0) return toast.error("Out of stock");
    addToCart(product);
    toast.success("Added to cart");
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    if (!user) return toast.error("Please log in to save items");
    try {
      await toggle(product._id);
      toast.success(wishlisted ? "Removed from wishlist" : "Added to wishlist");
      onWishlistChange?.(product._id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="group relative flex flex-col"
    >
      <Link to={`/product/${product._id}`} className="flex flex-1 flex-col">
        <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-cream/60">
          <img
            src={product.images?.[0]}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {discount > 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-cream">
              {discount}% Off
            </span>
          )}
          <button
            onClick={handleWishlist}
            className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-brand shadow-sm transition hover:bg-white"
            aria-label="wishlist"
          >
            {wishlisted ? <FaHeart className="text-accent" /> : <FaRegHeart />}
          </button>

          {/* Hover add-to-cart bar */}
          <button
            onClick={handleAdd}
            disabled={product.stockQuantity <= 0}
            className="absolute inset-x-3 bottom-3 flex translate-y-3 items-center justify-center gap-2 rounded-full bg-brand/95 py-2.5 text-xs font-semibold uppercase tracking-wide text-cream opacity-0 shadow-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            <FaCartPlus size={12} />
            {product.stockQuantity <= 0 ? "Out of Stock" : "Add to Cart"}
          </button>
        </div>

        <div className="mt-3.5 flex flex-1 flex-col">
          <h3 className="line-clamp-1 text-sm font-medium text-brand">{product.title}</h3>
          <div className="mt-1.5">
            <Rating value={product.ratingsAvg} count={product.ratingsCount} />
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-sm font-semibold text-brand">{inr(product.price)}</span>
            {discount > 0 && (
              <span className="text-xs text-brand/35 line-through">{inr(product.mrp)}</span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
