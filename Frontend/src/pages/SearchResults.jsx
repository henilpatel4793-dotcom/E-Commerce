import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaMagic } from "react-icons/fa";
import client from "../api/client";
import ProductCard from "../components/ProductCard";
import Loader from "../components/Loader";

// Uses the AI smart-search endpoint (typo-tolerant, natural language)
export default function SearchResults() {
  const [params] = useSearchParams();
  const query = params.get("q") || "";
  const [products, setProducts] = useState([]);
  const [interpreted, setInterpreted] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!query) return;
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await client.post("/ai/search", { query });
        setProducts(data.products);
        setInterpreted(data.interpreted);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [query]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex items-center gap-2 text-brand">
        <FaMagic />
        <span className="text-sm font-medium">AI Smart Search</span>
      </div>
      <h1 className="mt-1 text-2xl font-bold text-slate-800">
        Results for “{query}”
      </h1>
      {interpreted && interpreted.toLowerCase() !== query.toLowerCase() && (
        <p className="mt-1 text-sm text-slate-500">
          Understood as: <span className="font-medium text-slate-700">{interpreted}</span>
        </p>
      )}

      {loading ? (
        <Loader label="Searching..." />
      ) : products.length === 0 ? (
        <p className="py-20 text-center text-slate-400">
          No matches found. Try different words.
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
