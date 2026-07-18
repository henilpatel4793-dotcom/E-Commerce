import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaCartPlus,
  FaBolt,
  FaRobot,
  FaCheckCircle,
  FaHeart,
  FaRegHeart,
  FaTruck,
  FaShieldAlt,
  FaUndo,
  FaEdit,
  FaTrash,
  FaCheck,
} from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { useCart } from "../store/cartStore";
import { useAuth } from "../store/authStore";
import { useWishlist } from "../store/wishlistStore";
import { recordView } from "../utils/history";
import Rating from "../components/Rating";
import ProductCard from "../components/ProductCard";
import Loader from "../components/Loader";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [recs, setRecs] = useState([]);
  const [recsReason, setRecsReason] = useState("");
  const [recsLoading, setRecsLoading] = useState(true);
  const [reviews, setReviews] = useState([]);

  // Review form state
  const [editing, setEditing] = useState(false);
  const [myRating, setMyRating] = useState(5);
  const [myComment, setMyComment] = useState("");

  const addToCart = useCart((s) => s.addToCart);
  const user = useAuth((s) => s.user);
  const { has, toggle } = useWishlist();
  const wishlisted = has(id);

  const myReview = user && reviews.find((r) => String(r.userId) === String(user._id));

  const loadReviews = () => client.get(`/reviews/product/${id}`).then((r) => setReviews(r.data.reviews));

  useEffect(() => {
    window.scrollTo(0, 0);
    const run = async () => {
      setRecsLoading(true);
      setEditing(false);
      recordView(id); // track for "Recommended for you"
      const { data } = await client.get(`/products/${id}`);
      setProduct(data.product);
      setActiveImg(0);
      setQty(1);
      loadReviews();
      client
        .post("/ai/recommendations", { productId: id })
        .then((r) => {
          setRecs(r.data.products);
          setRecsReason(r.data.reasoning);
        })
        .finally(() => setRecsLoading(false));
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!product) return <Loader />;

  const discount =
    product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const inStock = product.stockQuantity > 0;

  const handleAddToCart = () => {
    if (!inStock) return toast.error("Out of stock");
    addToCart(product, qty);
    toast.success("Added to cart");
  };

  const handleBuyNow = () => {
    if (!inStock) return toast.error("Out of stock");
    addToCart(product, qty);
    navigate("/checkout");
  };

  const handleWishlist = async () => {
    if (!user) return toast.error("Please log in to save items");
    try {
      await toggle(id);
      toast.success(wishlisted ? "Removed from wishlist" : "Added to wishlist");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const startEdit = () => {
    setMyRating(myReview.rating);
    setMyComment(myReview.comment);
    setEditing(true);
    document.getElementById("review-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) return toast.error("Please log in to review");
    try {
      await client.post(`/reviews/product/${id}`, { rating: myRating, comment: myComment });
      await loadReviews();
      // refresh product rating average
      const { data } = await client.get(`/products/${id}`);
      setProduct(data.product);
      setEditing(false);
      setMyComment("");
      setMyRating(5);
      toast.success(myReview ? "Review updated!" : "Review submitted!");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteReview = async (reviewId) => {
    if (!confirm("Delete your review?")) return;
    try {
      await client.delete(`/reviews/${reviewId}`);
      await loadReviews();
      const { data } = await client.get(`/products/${id}`);
      setProduct(data.product);
      setEditing(false);
      toast.success("Review deleted");
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* Breadcrumb */}
      <nav className="mb-4 flex flex-wrap items-center gap-1 text-xs text-slate-400">
        <Link to="/" className="hover:text-brand">Home</Link>
        <span>/</span>
        <Link to={`/category/${product.category}`} className="hover:text-brand">
          {product.category}
        </Link>
        <span>/</span>
        <span className="truncate text-slate-500">{product.title}</span>
      </nav>

      {/* Main: gallery | info | buy box */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-5">
          <div className="flex gap-3">
            {/* Vertical thumbs (desktop) */}
            <div className="hidden flex-col gap-2 md:flex">
              {product.images?.map((img, i) => (
                <button
                  key={i}
                  onMouseEnter={() => setActiveImg(i)}
                  onClick={() => setActiveImg(i)}
                  className={`h-14 w-14 overflow-hidden rounded-lg border-2 ${
                    i === activeImg ? "border-brand" : "border-slate-200"
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
            {/* Main image */}
            <motion.div
              key={activeImg}
              initial={{ opacity: 0.5 }}
              animate={{ opacity: 1 }}
              className="flex-1 overflow-hidden rounded-2xl border border-slate-100 bg-white"
            >
              <img
                src={product.images?.[activeImg]}
                alt={product.title}
                className="aspect-square w-full object-cover"
              />
            </motion.div>
          </div>
          {/* Horizontal thumbs (mobile) */}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar md:hidden">
            {product.images?.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(i)}
                className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 ${
                  i === activeImg ? "border-brand" : "border-slate-200"
                }`}
              >
                <img src={img} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="lg:col-span-4">
          <p className="text-sm font-medium text-brand">{product.brand || product.category}</p>
          <h1 className="mt-1 text-xl font-semibold text-slate-900 sm:text-2xl">
            {product.title}
          </h1>
          <a href="#reviews" className="mt-2 flex items-center gap-2">
            <Rating value={product.ratingsAvg} size="text-base" />
            <span className="text-sm text-brand">{product.ratingsCount} ratings</span>
          </a>

          <hr className="my-4 border-slate-100" />

          <div className="flex items-end gap-3">
            {discount > 0 && (
              <span className="text-2xl font-light text-red-500">-{discount}%</span>
            )}
            <span className="text-3xl font-bold text-slate-900">{inr(product.price)}</span>
          </div>
          {discount > 0 && (
            <p className="mt-1 text-sm text-slate-400">
              M.R.P.: <span className="line-through">{inr(product.mrp)}</span>
            </p>
          )}
          <p className="mt-1 text-xs text-slate-400">Inclusive of all taxes</p>

          <hr className="my-4 border-slate-100" />

          <h3 className="mb-2 font-semibold text-slate-800">About this item</h3>
          <p className="text-sm leading-relaxed text-slate-600">{product.description}</p>
          {product.tags?.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {product.tags.map((t) => (
                <li key={t} className="flex items-center gap-2 text-sm text-slate-600">
                  <FaCheck className="text-green-500" size={11} />
                  <span className="capitalize">{t}</span>
                </li>
              ))}
            </ul>
          )}

          <table className="mt-4 text-sm">
            <tbody className="text-slate-600">
              <tr>
                <td className="py-1 pr-4 font-medium text-slate-400">Brand</td>
                <td>{product.brand || "—"}</td>
              </tr>
              <tr>
                <td className="py-1 pr-4 font-medium text-slate-400">Category</td>
                <td>{product.category}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Buy box */}
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 p-5">
            <span className="text-2xl font-bold text-slate-900">{inr(product.price)}</span>

            <div className="mt-3 flex items-start gap-2 text-sm text-slate-600">
              <FaTruck className="mt-0.5 text-brand" />
              <span>
                <span className="font-semibold text-slate-800">FREE delivery</span> on orders over ₹499
              </span>
            </div>

            <p className="mt-3 text-lg font-semibold">
              {inStock ? (
                <span className="text-green-600">In stock</span>
              ) : (
                <span className="text-red-500">Out of stock</span>
              )}
            </p>

            {inStock && (
              <div className="mt-3 flex items-center gap-3">
                <span className="text-sm text-slate-500">Qty:</span>
                <div className="flex items-center rounded-lg border border-slate-200">
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3 py-1 text-slate-500 hover:text-brand"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-medium">{qty}</span>
                  <button
                    onClick={() => setQty((q) => Math.min(product.stockQuantity, q + 1))}
                    className="px-3 py-1 text-slate-500 hover:text-brand"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={handleAddToCart}
              disabled={!inStock}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-amber-400 py-2.5 font-semibold text-slate-900 hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FaCartPlus /> Add to Cart
            </button>
            <button
              onClick={handleBuyNow}
              disabled={!inStock}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-2.5 font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FaBolt /> Buy Now
            </button>
            <button
              onClick={handleWishlist}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {wishlisted ? <FaHeart className="text-brand" /> : <FaRegHeart />}
              {wishlisted ? "In Wishlist" : "Add to Wishlist"}
            </button>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <p className="flex items-center gap-2"><FaShieldAlt className="text-slate-400" /> Secure transaction</p>
              <p className="flex items-center gap-2"><FaUndo className="text-slate-400" /> 7-day replacement</p>
              <p className="flex items-center gap-2"><FaCheckCircle className="text-slate-400" /> Cash on Delivery available</p>
            </div>
          </div>
        </div>
      </div>

      {/* AI Recommendations */}
      <section className="mt-12">
        <div className="mb-1 flex items-center gap-2 text-brand">
          <FaRobot />
          <h2 className="text-lg font-bold text-slate-800">You might also like</h2>
        </div>
        {recsReason && <p className="mb-4 text-sm text-slate-500">{recsReason}</p>}
        {recsLoading ? (
          <Loader label="Loading products..." />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {recs.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Reviews */}
      <section id="reviews" className="mt-12 grid gap-8 md:grid-cols-2">
        {/* List + summary */}
        <div>
          <h2 className="text-lg font-bold text-slate-800">Ratings & Reviews</h2>
          <div className="mt-3 flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm">
            <div className="text-center">
              <p className="text-4xl font-extrabold text-slate-900">
                {product.ratingsAvg || 0}
              </p>
              <Rating value={product.ratingsAvg} />
              <p className="mt-1 text-xs text-slate-400">{product.ratingsCount} ratings</p>
            </div>
            <p className="text-sm text-slate-500">
              {reviews.length} {reviews.length === 1 ? "review" : "reviews"} from verified buyers.
            </p>
          </div>

          <div className="mt-4 space-y-4">
            {reviews.length === 0 && (
              <p className="text-sm text-slate-400">No reviews yet. Be the first!</p>
            )}
            {reviews.map((r) => {
              const mine = user && String(r.userId) === String(user._id);
              return (
                <div key={r._id} className="rounded-xl bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-semibold text-slate-800">
                      {r.userName}
                      {mine && (
                        <span className="rounded bg-brand/10 px-1.5 py-0.5 text-[10px] font-bold text-brand">
                          YOU
                        </span>
                      )}
                    </span>
                    <Rating value={r.rating} />
                  </div>
                  {r.comment && <p className="mt-2 text-sm text-slate-600">{r.comment}</p>}
                  <p className="mt-1 text-xs text-slate-400">{fmtDate(r.createdAt)}</p>
                  {mine && (
                    <div className="mt-2 flex gap-3">
                      <button
                        onClick={startEdit}
                        className="flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                      >
                        <FaEdit size={11} /> Edit
                      </button>
                      <button
                        onClick={() => deleteReview(r._id)}
                        className="flex items-center gap-1 text-xs font-medium text-red-500 hover:underline"
                      >
                        <FaTrash size={11} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Write / edit review */}
        <div id="review-form">
          <h2 className="mb-3 text-lg font-bold text-slate-800">
            {editing ? "Edit your review" : "Write a Review"}
          </h2>
          {!user ? (
            <p className="rounded-xl bg-white p-4 text-sm text-slate-500 shadow-sm">
              Please{" "}
              <Link to="/login" className="font-semibold text-brand">log in</Link> to write a review.
            </p>
          ) : myReview && !editing ? (
            <div className="rounded-xl bg-white p-4 text-sm text-slate-600 shadow-sm">
              <p className="flex items-center gap-2 font-medium text-green-600">
                <FaCheckCircle /> You've already reviewed this product.
              </p>
              <p className="mt-1 text-slate-500">
                You can <button onClick={startEdit} className="font-semibold text-brand">edit</button>{" "}
                or{" "}
                <button onClick={() => deleteReview(myReview._id)} className="font-semibold text-red-500">delete</button>{" "}
                it anytime — one review per product.
              </p>
            </div>
          ) : (
            <form onSubmit={submitReview} className="rounded-xl bg-white p-4 shadow-sm">
              <label className="text-sm font-medium text-slate-600">Your rating</label>
              <div className="mt-2 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => setMyRating(n)}
                    className={`text-2xl ${n <= myRating ? "text-amber-400" : "text-slate-200"}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                value={myComment}
                onChange={(e) => setMyComment(e.target.value)}
                placeholder="Share your experience with this product..."
                rows={4}
                className="mt-3 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
              />
              <div className="mt-3 flex gap-2">
                <button className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
                  <FaCheckCircle /> {editing ? "Update Review" : "Submit Review"}
                </button>
                {editing && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setMyComment("");
                      setMyRating(5);
                    }}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
