import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaHeart } from "react-icons/fa";
import client from "../api/client";
import ProductCard from "../components/ProductCard";
import Loader from "../components/Loader";

export default function Wishlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () =>
    client
      .get("/users/wishlist")
      .then((r) => setItems(r.data.wishlist || []))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Loader />;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <FaHeart className="mx-auto text-5xl text-slate-300" />
        <h2 className="mt-4 text-xl font-bold text-slate-800">Your Wish List is empty</h2>
        <p className="mt-1 text-xs text-slate-500">
          Tap the heart icon on any product to save it for later.
        </p>
        <Link
          to="/products"
          className="mt-5 inline-block rounded-full bg-cta-yellow px-6 py-2.5 text-xs font-bold text-slate-900 hover:bg-cta-yellow-hover"
        >
          Explore Products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-6 sm:px-4">
      <div className="mb-4 flex items-baseline justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Your Wish List ({items.length})</h1>
        <Link to="/products" className="text-xs font-semibold text-link hover:underline">
          Continue shopping
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {items.map((p) => (
          <ProductCard key={p._id} product={p} onWishlistChange={load} />
        ))}
      </div>
    </div>
  );
}
