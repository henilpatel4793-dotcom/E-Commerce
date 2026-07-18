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
      .then((r) => setItems(r.data.wishlist))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const onChange = () => load();

  if (loading) return <Loader />;

  if (items.length === 0)
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <FaHeart className="mx-auto text-5xl text-slate-300" />
        <h2 className="mt-4 text-xl font-bold text-slate-700">Your wishlist is empty</h2>
        <Link
          to="/products"
          className="mt-6 inline-block rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark"
        >
          Discover Products
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800">My Wishlist</h1>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p._id} product={p} onWishlistChange={onChange} />
        ))}
      </div>
    </div>
  );
}
