import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import client from "../api/client";
import ProductCard from "../components/ProductCard";
import Loader from "../components/Loader";

// Per-category landing styling
const CAT_META = {
  Electronics: { tag: "Top gadgets, big savings", grad: "from-brand-dark to-brand" },
  Fashion: { tag: "Trending styles for everyone", grad: "from-brand-dark to-brand" },
  Home: { tag: "Make your space beautiful", grad: "from-brand-dark to-brand" },
  Beauty: { tag: "Glow up for less", grad: "from-brand-dark to-brand" },
  Sports: { tag: "Gear up and play your best", grad: "from-brand-dark to-brand" },
  Books: { tag: "Stories worth your time", grad: "from-brand-dark to-brand" },
};

export default function ProductList() {
  const { category } = useParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [meta, setMeta] = useState({ brands: [], bannerImg: null });
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [filters, setFilters] = useState({
    sort: "",
    maxPrice: "",
    brand: "",
  });

  useEffect(() => {
    client.get("/products/categories").then((r) => setCategories(r.data.categories));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resolvedCategory = category || categoryFilter;
      const { data } = await client.get("/products", {
        params: {
          page,
          limit: 12,
          category: resolvedCategory,
          sort: filters.sort || undefined,
          maxPrice: filters.maxPrice || undefined,
          brand: filters.brand || undefined,
        },
      });
      setProducts(data.products);
      setTotalPages(data.totalPages);

      if (!category) {
        setMeta({ brands: [], bannerImg: null });
      } else {
        const seen = new Map();
        data.products.forEach((p) => {
          if (p.brand && !seen.has(p.brand)) seen.set(p.brand, p.images?.[0]);
        });
        setMeta({
          brands: [...seen].map(([brand, image]) => ({ brand, image })),
          bannerImg: data.products[0]?.images?.[0] || null,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [page, category, categoryFilter, filters.sort, filters.maxPrice, filters.brand]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [load]);

  const update = (key, val) => {
    if (key === "category") {
      setCategoryFilter(val);
      setFilters((f) => ({ ...f, brand: "" }));
    } else {
      setFilters((f) => ({ ...f, [key]: val }));
    }
    setPage(1);
  };

  const catMeta = CAT_META[category] || { tag: "Explore our best picks", grad: "from-slate-700 to-slate-900" };

  return (
    <div>
      {/* Category landing hero */}
      {category && (
        <section className="mx-auto max-w-7xl px-4 pt-4">
          <div className={`relative overflow-hidden rounded-2xl bg-linear-to-r ${catMeta.grad}`}>
            <div className="flex items-center justify-between gap-4 p-6 sm:p-8">
              <div className="text-white">
                <motion.h1
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-2xl font-extrabold sm:text-4xl"
                >
                  {category}
                </motion.h1>
                <p className="mt-1 text-sm text-white/90 sm:text-base">{catMeta.tag}</p>
              </div>
              {meta.bannerImg && (
                <motion.img
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  src={meta.bannerImg}
                  alt={category}
                  className="hidden h-28 w-28 rounded-xl object-cover shadow-lg sm:block"
                />
              )}
            </div>
          </div>

          {/* Brand tiles */}
          {meta.brands.length > 0 && (
            <div className="mt-4">
              <h2 className="mb-2 text-sm font-semibold text-slate-700">Shop by Brand</h2>
              <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                <button
                  onClick={() => update("brand", "")}
                  className={`flex shrink-0 flex-col items-center gap-1.5 ${
                    !filters.brand ? "opacity-100" : "opacity-70"
                  }`}
                >
                  <span
                    className={`grid h-16 w-16 place-items-center rounded-full text-xs font-bold ${
                      !filters.brand ? "bg-brand text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    All
                  </span>
                  <span className="text-xs text-slate-500">All</span>
                </button>
                {meta.brands.map((b) => (
                  <button
                    key={b.brand}
                    onClick={() => update("brand", b.brand)}
                    className="flex shrink-0 flex-col items-center gap-1.5"
                  >
                    <span
                      className={`h-16 w-16 overflow-hidden rounded-full border-2 ${
                        filters.brand === b.brand ? "border-brand" : "border-transparent"
                      }`}
                    >
                      <img src={b.image} alt={b.brand} className="h-full w-full object-cover" />
                    </span>
                    <span
                      className={`max-w-16 truncate text-xs ${
                        filters.brand === b.brand ? "font-semibold text-brand" : "text-slate-500"
                      }`}
                    >
                      {b.brand}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <div className="mx-auto max-w-7xl px-4 py-6">
        {!category && (
          <h1 className="text-2xl font-bold text-slate-800">All Products</h1>
        )}

        {/* Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select
            value={category || categoryFilter}
            onChange={(e) => update("category", e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={filters.sort}
            onChange={(e) => update("sort", e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>

          <select
            value={filters.maxPrice}
            onChange={(e) => update("maxPrice", e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">Any price</option>
            <option value="500">Under ₹500</option>
            <option value="1000">Under ₹1,000</option>
            <option value="2000">Under ₹2,000</option>
            <option value="5000">Under ₹5,000</option>
          </select>

          {filters.brand && (
            <button
              onClick={() => update("brand", "")}
              className="rounded-lg bg-brand/10 px-3 py-2 text-sm font-medium text-brand"
            >
              {filters.brand} ✕
            </button>
          )}
        </div>

        {loading ? (
          <Loader />
        ) : products.length === 0 ? (
          <p className="py-20 text-center text-slate-400">No products found.</p>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm disabled:opacity-40"
                >
                  Prev
                </button>
                <span className="text-sm text-slate-500">
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
