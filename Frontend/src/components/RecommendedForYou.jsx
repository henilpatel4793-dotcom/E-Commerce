import { useEffect, useState } from "react";
import { FaRobot } from "react-icons/fa";
import client from "../api/client";
import { getHistory } from "../utils/history";
import { useAuth } from "../store/authStore";
import ProductCard from "./ProductCard";
import Loader from "./Loader";

// Home-page personalized strip based on browsing history (always shows something).
export default function RecommendedForYou() {
  const [products, setProducts] = useState([]);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const user = useAuth((s) => s.user);

  useEffect(() => {
    client
      .post("/products/recommended", { seenIds: getHistory() })
      .then((r) => {
        setProducts(r.data.products);
        setReason(r.data.reason);
      })
      .finally(() => setLoading(false));
  }, [user?.email]);

  if (!loading && products.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-4">
      <div className="mb-4 flex items-center gap-2 text-accent">
        <FaRobot />
        <h2 className="text-lg font-bold text-slate-800 sm:text-xl">Recommended for You</h2>
        {reason && (
          <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-brand">
            {reason}
          </span>
        )}
      </div>
      {loading ? (
        <Loader label="Finding picks for you..." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}
