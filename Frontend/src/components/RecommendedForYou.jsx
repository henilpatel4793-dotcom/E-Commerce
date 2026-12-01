import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import client from "../api/client";
import { getHistory } from "../utils/history";
import { useAuth } from "../store/authStore";
import ProductCard from "./ProductCard";
import Loader from "./Loader";

export default function RecommendedForYou() {
  const [products, setProducts] = useState([]);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const user = useAuth((s) => s.user);

  useEffect(() => {
    client
      .post("/products/recommended", { seenIds: getHistory() })
      .then((r) => {
        setProducts(r.data.products || []);
        setReason(r.data.reason || "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.email]);

  if (!loading && products.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-3 py-3 sm:px-4">
      <div className="rounded-md bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Recommended for You</h2>
            {reason && (
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {reason}
              </span>
            )}
          </div>
          <Link to="/products" className="text-sm font-medium text-link hover:underline">
            Explore more
          </Link>
        </div>
        {loading ? (
          <Loader label="Loading recommendations..." />
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {products.slice(0, 6).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
