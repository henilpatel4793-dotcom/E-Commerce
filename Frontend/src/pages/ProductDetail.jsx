import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  FaCheckCircle,
  FaHeart,
  FaRegHeart,
  FaTruck,
  FaShieldAlt,
  FaUndo,
  FaEdit,
  FaTrash,
  FaCheck,
  FaMapMarkerAlt,
  FaShareAlt,
  FaTag,
  FaStar,
  FaLock,
} from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { useCart } from "../store/cartStore";
import { useAuth } from "../store/authStore";
import { useWishlist } from "../store/wishlistStore";
import { useLocationStore } from "../store/locationStore";
import { recordView } from "../utils/history";
import Rating from "../components/Rating";
import ProductCard from "../components/ProductCard";
import ProductImage from "../components/ProductImage";
import RecentlyViewed from "../components/RecentlyViewed";
import Loader from "../components/Loader";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { city, pincode, setLocation } = useLocationStore();

  const [product, setProduct] = useState(null);
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [recs, setRecs] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [breakdown, setBreakdown] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
  const [coupons, setCoupons] = useState([]);

  // Pincode serviceability checker
  const [pinInput, setPinInput] = useState(pincode);
  const [pinChecked, setPinChecked] = useState(true);

  // Review form
  const [editing, setEditing] = useState(false);
  const [myRating, setMyRating] = useState(5);
  const [myTitle, setMyTitle] = useState("");
  const [myComment, setMyComment] = useState("");

  const addToCart = useCart((s) => s.addToCart);
  const user = useAuth((s) => s.user);
  const { has, toggle } = useWishlist();
  const wishlisted = has(id);

  const myReview = user && reviews.find((r) => String(r.userId) === String(user._id));

  const loadReviews = () =>
    client.get(`/reviews/product/${id}`).then((r) => {
      setReviews(r.data.reviews || []);
      if (r.data.breakdown) setBreakdown(r.data.breakdown);
    });

  useEffect(() => {
    window.scrollTo(0, 0);
    recordView(id);

    client
      .get(`/products/${id}`)
      .then(({ data }) => {
        setProduct(data.product);
        setActiveImg(0);
        setQty(1);
        setEditing(false);
        // Load similar products in same department
        client
          .get("/products", { params: { category: data.product.category, limit: 7, sort: "rating" } })
          .then((r) => setRecs((r.data.products || []).filter((x) => String(x._id) !== String(id)).slice(0, 6)))
          .catch(() => {});
      })
      .catch(() => setProduct(undefined));

    loadReviews().catch(() => {});
    client
      .get("/coupons/active")
      .then((r) => setCoupons(r.data.coupons || []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (product === null) return <Loader />;
  if (product === undefined) {
    return (
      <div className="py-24 text-center">
        <h2 className="text-xl font-bold text-slate-800">Product not found</h2>
        <Link to="/products" className="mt-3 inline-block text-sm font-semibold text-link hover:underline">
          Return to catalog
        </Link>
      </div>
    );
  }

  const discount =
    product.discountPct ||
    (product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0);
  const inStock = product.stockQuantity > 0;

  // Delivery date calculation based on pincode first digit
  const daysOffset = pinInput.startsWith("38") || pinInput.startsWith("40") ? 2 : 4;
  const etaDate = new Date();
  etaDate.setDate(etaDate.getDate() + daysOffset);
  const etaLabel = etaDate.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  const handleAddToCart = () => {
    if (!inStock) return toast.error("Out of stock");
    addToCart(product, qty);
    toast.success("Added to Cart");
  };

  const handleBuyNow = () => {
    if (!inStock) return toast.error("Out of stock");
    addToCart(product, qty);
    navigate("/checkout");
  };

  const handleWishlist = async () => {
    if (!user) return toast.error("Please sign in to save items");
    try {
      await toggle(id);
      toast.success(wishlisted ? "Removed from Wish List" : "Added to Wish List");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: product.title, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url);
      toast.success("Product link copied!");
    }
  };

  const checkPincode = (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pinInput)) {
      return toast.error("Enter a valid 6-digit pincode");
    }
    setLocation({ city, pincode: pinInput });
    setPinChecked(true);
    toast.success(`Delivery available to ${pinInput}`);
  };

  const startEdit = () => {
    setMyRating(myReview.rating);
    setMyTitle(myReview.title || "");
    setMyComment(myReview.comment || "");
    setEditing(true);
    document.getElementById("review-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) return toast.error("Please sign in to write a review");
    try {
      await client.post(`/reviews/product/${id}`, {
        rating: myRating,
        title: myTitle,
        comment: myComment,
      });
      await loadReviews();
      const { data } = await client.get(`/products/${id}`);
      setProduct(data.product);
      setEditing(false);
      setMyTitle("");
      setMyComment("");
      setMyRating(5);
      toast.success(myReview ? "Review updated!" : "Review posted!");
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

  const totalRevCount = reviews.length || 1;

  return (
    <div className="pb-8">
      <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-4">
        {/* Breadcrumb */}
        <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <Link to="/" className="hover:underline">Home</Link>
          <span>›</span>
          <Link to={`/category/${encodeURIComponent(product.category)}`} className="hover:underline">
            {product.category}
          </Link>
          {product.brand && (
            <>
              <span>›</span>
              <Link to={`/products?brand=${encodeURIComponent(product.brand)}`} className="hover:underline">
                {product.brand}
              </Link>
            </>
          )}
          <span>›</span>
          <span className="truncate text-slate-700">{product.title}</span>
        </nav>

        {/* Main 3-Column Product Card */}
        <div className="grid gap-6 rounded-md border border-slate-200 bg-white p-4 sm:p-6 lg:grid-cols-12">
          {/* Column 1: Image Gallery (5 cols) */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 flex gap-3">
              {/* Vertical thumbnails */}
              <div className="hidden flex-col gap-2 sm:flex">
                {product.images?.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onMouseEnter={() => setActiveImg(i)}
                    onClick={() => setActiveImg(i)}
                    className={`h-14 w-14 overflow-hidden rounded border-2 ${
                      i === activeImg ? "border-accent shadow-xs" : "border-slate-200"
                    }`}
                  >
                    <ProductImage
                      src={img}
                      alt={product.title}
                      category={product.category}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>

              {/* Main image */}
              <div className="relative flex-1 overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                <ProductImage
                  src={product.images?.[activeImg]}
                  alt={product.title}
                  category={product.category}
                  loading="eager"
                  className="aspect-square w-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share product"
                  className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-slate-700 shadow-sm hover:text-link"
                >
                  <FaShareAlt size={14} />
                </button>
              </div>
            </div>

            {/* Mobile thumbnails */}
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto sm:hidden">
              {product.images?.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded border-2 ${
                    i === activeImg ? "border-accent" : "border-slate-200"
                  }`}
                >
                  <ProductImage
                    src={img}
                    alt={product.title}
                    category={product.category}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Column 2: Product Info, Offers & Specs (4 cols) */}
          <div className="lg:col-span-4">
            {product.brand && (
              <Link
                to={`/products?brand=${encodeURIComponent(product.brand)}`}
                className="text-xs font-semibold text-link hover:underline"
              >
                Visit the {product.brand} Store
              </Link>
            )}
            <h1 className="mt-1 text-xl font-semibold leading-snug text-slate-900 sm:text-2xl">
              {product.title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <a href="#reviews" className="flex items-center gap-1.5 hover:underline">
                <span className="text-sm font-semibold text-slate-800">
                  {(product.ratingsAvg || 0).toFixed(1)}
                </span>
                <Rating value={product.ratingsAvg || 0} size="text-sm" />
                <span className="text-xs font-medium text-link">
                  {(product.ratingsCount || 0).toLocaleString("en-IN")} ratings
                </span>
              </a>
              {product.ratingsAvg >= 4.5 && (
                <span className="rounded-xs bg-subnav px-2 py-0.5 text-[11px] font-bold text-white">
                  ShopZone&apos;s Choice
                </span>
              )}
            </div>

            <hr className="my-3.5 border-slate-200" />

            {/* Deal & Price */}
            {discount >= 15 && (
              <span className="mb-1.5 inline-block rounded-xs bg-deal px-2 py-0.5 text-xs font-bold text-white">
                Limited time deal
              </span>
            )}
            <div className="flex items-baseline gap-2.5">
              {discount > 0 && (
                <span className="text-2xl font-light text-deal">-{discount}%</span>
              )}
              <span className="text-3xl font-bold text-slate-900">{inr(product.price)}</span>
            </div>
            {product.mrp > product.price && (
              <p className="mt-0.5 text-xs text-slate-500">
                M.R.P.: <span className="line-through">{inr(product.mrp)}</span>
              </p>
            )}
            <p className="mt-1 text-xs text-slate-600">Inclusive of all taxes</p>

            {/* Offers Strip */}
            {coupons.length > 0 && (
              <div className="mt-4 rounded-md border border-slate-200 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <FaTag className="text-accent" /> Available Offers (Click to copy code)
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {coupons.slice(0, 2).map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(c.code);
                        toast.success(`Copied ${c.code} — apply at checkout!`);
                      }}
                      className="rounded border border-slate-200 bg-slate-50 p-2 text-left transition hover:border-accent hover:bg-amber-50/40"
                    >
                      <p className="text-xs font-extrabold text-slate-900">{c.code}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">{c.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Trust Icons */}
            <div className="my-4 grid grid-cols-3 gap-2 border-y border-slate-200 py-3 text-center text-xs text-link">
              <div className="flex flex-col items-center gap-1">
                <FaTruck className="text-slate-600" size={16} />
                <span>{product.price >= 499 ? "Free Delivery" : "Fast Delivery"}</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <FaUndo className="text-slate-600" size={16} />
                <span>7 Days Replacement</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <FaShieldAlt className="text-slate-600" size={16} />
                <span>1 Year Warranty</span>
              </div>
            </div>

            {/* Key Specifications */}
            <div className="mb-4 space-y-1.5 text-xs">
              {product.brand && (
                <div className="grid grid-cols-3">
                  <span className="font-bold text-slate-700">Brand</span>
                  <span className="col-span-2 text-slate-800">{product.brand}</span>
                </div>
              )}
              <div className="grid grid-cols-3">
                <span className="font-bold text-slate-700">Department</span>
                <span className="col-span-2 text-slate-800">{product.category}</span>
              </div>
              {product.sku && (
                <div className="grid grid-cols-3">
                  <span className="font-bold text-slate-700">Item Model / SKU</span>
                  <span className="col-span-2 text-slate-800">#{product.sku}</span>
                </div>
              )}
            </div>

            <hr className="my-3.5 border-slate-200" />

            <h3 className="mb-2 text-sm font-bold text-slate-900">About this item</h3>
            <p className="text-sm leading-relaxed text-slate-700">{product.description}</p>
            {(product.highlights?.length > 0 || product.tags?.length > 0) && (
              <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                {(product.highlights?.length ? product.highlights : product.tags).map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <FaCheck className="mt-0.5 shrink-0 text-green-600" size={10} />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Column 3: Classic Amazon Buy Box (3 cols) */}
          <div className="lg:col-span-3">
            <div className="rounded-lg border border-slate-300 bg-white p-4">
              <div className="text-2xl font-bold text-slate-900">{inr(product.price)}</div>
              <p className="mt-1 text-xs text-slate-700">
                <span className="font-bold text-link">
                  {product.price >= 499 ? "FREE delivery" : "₹49 delivery"}
                </span>{" "}
                <strong className="text-slate-900">{etaLabel}</strong>
              </p>

              {/* Pincode Checker */}
              <form onSubmit={checkPincode} className="mt-3">
                <label className="flex items-center gap-1 text-xs text-link">
                  <FaMapMarkerAlt size={11} className="text-slate-600" />
                  Delivering to {city} {pincode}
                </label>
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                      setPinChecked(false);
                    }}
                    placeholder="Enter pincode"
                    maxLength={6}
                    inputMode="numeric"
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                  />
                  <button
                    type="submit"
                    className="rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    Check
                  </button>
                </div>
                {pinChecked && (
                  <p className="mt-1 text-[11px] text-green-700">
                    ✓ Cash on Delivery &amp; doorstep replacement eligible
                  </p>
                )}
              </form>

              {/* Stock Status */}
              <p className={`mt-3 text-base font-semibold ${inStock ? "text-[#007600]" : "text-red-600"}`}>
                {inStock
                  ? product.stockQuantity <= 8
                    ? `Only ${product.stockQuantity} left in stock — order soon`
                    : "In stock"
                  : "Currently unavailable"}
              </p>

              <div className="mt-2 space-y-0.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-500">Ships from</span>
                  <span className="font-medium text-slate-800">ShopZone Fulfillment</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Sold by</span>
                  <span className="font-medium text-link">
                    {product.sellerId?.name || "Cloudtail Retail"}
                  </span>
                </div>
              </div>

              {inStock && (
                <div className="mt-4">
                  <label className="text-xs font-semibold text-slate-700">Quantity:</label>
                  <select
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-medium outline-none focus:border-accent"
                  >
                    {Array.from({ length: Math.min(10, product.stockQuantity) }, (_, i) => i + 1).map(
                      (n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}

              {/* Yellow Add to Cart & Orange Buy Now */}
              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!inStock}
                  className="w-full rounded-full bg-cta-yellow py-2.5 text-sm font-semibold text-slate-900 shadow-2xs transition hover:bg-cta-yellow-hover disabled:cursor-not-allowed disabled:bg-slate-200"
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={!inStock}
                  className="w-full rounded-full bg-cta-orange py-2.5 text-sm font-semibold text-slate-900 shadow-2xs transition hover:bg-cta-orange-hover disabled:cursor-not-allowed disabled:bg-slate-200"
                >
                  Buy Now
                </button>
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                <FaLock size={11} /> Secure transaction
              </p>

              <hr className="my-3 border-slate-200" />

              <button
                type="button"
                onClick={handleWishlist}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-slate-50 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
              >
                {wishlisted ? <FaHeart className="text-red-500" /> : <FaRegHeart />}
                {wishlisted ? "Saved in Wish List" : "Add to Wish List"}
              </button>
            </div>
          </div>
        </div>

        {/* Similar Products */}
        {recs.length > 0 && (
          <section className="mt-6 rounded-md border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="mb-4 text-lg font-bold text-slate-900">
              Products related to this item
            </h2>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-6">
              {recs.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* Customer Reviews with 5-Star Histogram */}
        <section id="reviews" className="mt-6 rounded-md border border-slate-200 bg-white p-4 sm:p-6">
          <div className="grid gap-8 md:grid-cols-12">
            {/* Left: Rating Summary & Histogram */}
            <div className="md:col-span-4">
              <h2 className="text-lg font-bold text-slate-900">Customer reviews</h2>
              <div className="mt-2 flex items-center gap-2">
                <Rating value={product.ratingsAvg || 0} size="text-base" />
                <span className="text-sm font-bold text-slate-900">
                  {(product.ratingsAvg || 0).toFixed(1)} out of 5
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {(product.ratingsCount || 0).toLocaleString("en-IN")} global ratings
              </p>

              <div className="mt-4 space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const pct =
                    reviews.length > 0
                      ? Math.round(((breakdown[star] || 0) / totalRevCount) * 100)
                      : star === 5
                      ? 65
                      : star === 4
                      ? 25
                      : star === 3
                      ? 7
                      : 2;
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="w-11 font-medium text-link">{star} star</span>
                      <div className="h-4 flex-1 overflow-hidden rounded-xs border border-slate-200 bg-slate-100">
                        <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-9 text-right text-slate-600">{pct}%</span>
                    </div>
                  );
                })}
              </div>

              {/* Write Review Form */}
              <div id="review-form" className="mt-6 border-t border-slate-200 pt-4">
                <h3 className="text-sm font-bold text-slate-900">Review this product</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Share your thoughts with other customers
                </p>

                {!user ? (
                  <Link
                    to="/login"
                    className="mt-3 block rounded-md border border-slate-300 py-2 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Sign in to write a customer review
                  </Link>
                ) : myReview && !editing ? (
                  <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs">
                    <p className="font-semibold text-slate-800">You reviewed this item</p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={startEdit}
                        className="flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold hover:bg-slate-100"
                      >
                        <FaEdit size={11} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteReview(myReview._id)}
                        className="flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 font-semibold text-red-600 hover:bg-red-50"
                      >
                        <FaTrash size={11} /> Delete
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={submitReview} className="mt-3 space-y-2.5">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setMyRating(n)}
                          className={`text-lg ${n <= myRating ? "text-accent" : "text-slate-300"}`}
                        >
                          <FaStar />
                        </button>
                      ))}
                    </div>
                    <input
                      value={myTitle}
                      onChange={(e) => setMyTitle(e.target.value)}
                      placeholder="Headline (e.g. Great battery life)"
                      className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-accent"
                    />
                    <textarea
                      required
                      rows={3}
                      value={myComment}
                      onChange={(e) => setMyComment(e.target.value)}
                      placeholder="What did you like or dislike?"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-xs outline-none focus:border-accent"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="rounded-full bg-cta-yellow px-4 py-1.5 text-xs font-semibold text-slate-900 hover:bg-cta-yellow-hover"
                      >
                        {editing ? "Update Review" : "Submit Review"}
                      </button>
                      {editing && (
                        <button
                          type="button"
                          onClick={() => setEditing(false)}
                          className="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Right: Reviews List */}
            <div className="md:col-span-8">
              <h3 className="mb-4 text-base font-bold text-slate-900">
                Top reviews from India
              </h3>
              {reviews.length === 0 ? (
                <p className="py-8 text-sm text-slate-500">
                  No written reviews yet. Be the first to review this product!
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {reviews.map((r) => (
                    <div key={r._id} className="py-4 first:pt-0">
                      <div className="flex items-center gap-2">
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                          {(r.userName || "C")[0].toUpperCase()}
                        </span>
                        <span className="text-xs font-semibold text-slate-800">
                          {r.userName || "Customer"}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <Rating value={r.rating} size="text-xs" />
                        {r.title && (
                          <span className="text-xs font-bold text-slate-900">{r.title}</span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                        <span>Reviewed on {fmtDate(r.createdAt)}</span>
                        {r.verifiedPurchase && (
                          <span className="flex items-center gap-1 font-bold text-[#c45500]">
                            <FaCheckCircle size={10} /> Verified Purchase
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-700">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Browsing History */}
      <RecentlyViewed excludeId={id} />
    </div>
  );
}
