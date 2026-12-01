import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams, useNavigate } from "react-router-dom";
import { FaFilter, FaStar, FaRegStar, FaTimes, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import client from "../api/client";
import ProductCard from "../components/ProductCard";
import Loader from "../components/Loader";

const PRICE_BUCKETS = [
  { label: "Under ₹500", min: "", max: "500" },
  { label: "₹500 – ₹1,000", min: "500", max: "1000" },
  { label: "₹1,000 – ₹5,000", min: "1000", max: "5000" },
  { label: "₹5,000 – ₹20,000", min: "5000", max: "20000" },
  { label: "Over ₹20,000", min: "20000", max: "" },
];

const DISCOUNT_BUCKETS = [
  { label: "10% Off or more", val: "10" },
  { label: "20% Off or more", val: "20" },
  { label: "30% Off or more", val: "30" },
];

export default function ProductList() {
  const { category: routeCategory } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const activeCategory = routeCategory || searchParams.get("category") || "all";
  const q = searchParams.get("q") || "";
  const brandParam = searchParams.get("brand") || "";
  const selectedBrands = brandParam ? brandParam.split(",").filter(Boolean) : [];
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const minRating = searchParams.get("minRating") || "";
  const minDiscount = searchParams.get("minDiscount") || "";
  const inStock = searchParams.get("inStock") || "";
  const sort = searchParams.get("sort") || "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));

  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const queryKey = JSON.stringify({
    page,
    activeCategory,
    q,
    brandParam,
    minPrice,
    maxPrice,
    minRating,
    minDiscount,
    inStock,
    sort,
  });
  const [loadedKey, setLoadedKey] = useState("");
  const loading = loadedKey !== queryKey;

  const [facets, setFacets] = useState({ categories: [], brands: [] });
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Custom price inputs synced when URL price bounds change
  const priceKey = `${minPrice}|${maxPrice}`;
  const [prevPriceKey, setPrevPriceKey] = useState(priceKey);
  const [customMin, setCustomMin] = useState(minPrice);
  const [customMax, setCustomMax] = useState(maxPrice);
  if (priceKey !== prevPriceKey) {
    setPrevPriceKey(priceKey);
    setCustomMin(minPrice);
    setCustomMax(maxPrice);
  }

  // Fetch facets whenever category or search query changes
  useEffect(() => {
    client
      .get("/products/facets", {
        params: {
          category: activeCategory !== "all" ? activeCategory : undefined,
          q: q || undefined,
        },
      })
      .then((r) => setFacets(r.data))
      .catch(() => {});
  }, [activeCategory, q]);

  // Fetch paginated products
  useEffect(() => {
    let cancelled = false;
    client
      .get("/products", {
        params: {
          page,
          limit: 24,
          category: activeCategory !== "all" ? activeCategory : undefined,
          q: q || undefined,
          brand: brandParam || undefined,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          minRating: minRating || undefined,
          minDiscount: minDiscount || undefined,
          inStock: inStock || undefined,
          sort: sort || undefined,
        },
      })
      .then(({ data }) => {
        if (cancelled) return;
        setProducts(data.products || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(queryKey);
      });

    return () => {
      cancelled = true;
    };
  }, [queryKey, page, activeCategory, q, brandParam, minPrice, maxPrice, minRating, minDiscount, inStock, sort]);

  const updateParams = (patch, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === null || v === "" || v === "all") {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    }
    if (resetPage) next.delete("page");
    setSearchParams(next);
  };

  const selectCategory = (cat) => {
    const next = new URLSearchParams(searchParams);
    next.delete("brand");
    next.delete("page");
    if (cat === "all") {
      next.delete("category");
      navigate(`/products?${next.toString()}`);
    } else if (routeCategory) {
      navigate(`/category/${encodeURIComponent(cat)}?${next.toString()}`);
    } else {
      next.set("category", cat);
      setSearchParams(next);
    }
  };

  const toggleBrand = (b) => {
    const set = new Set(selectedBrands);
    if (set.has(b)) set.delete(b);
    else set.add(b);
    updateParams({ brand: [...set].join(",") });
  };

  const clearAllFilters = () => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (routeCategory) {
      navigate(`/category/${encodeURIComponent(routeCategory)}`);
    } else {
      setSearchParams(next);
    }
  };

  const hasActiveFilters =
    Boolean(brandParam || minPrice || maxPrice || minRating || minDiscount || inStock) ||
    (!routeCategory && activeCategory !== "all");

  const startIdx = total === 0 ? 0 : (page - 1) * 24 + 1;
  const endIdx = Math.min(total, page * 24);

  const filterPanelContent = (
    <div className="space-y-5 text-sm">
      {/* Department */}
      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-900">
          Department
        </h3>
        <ul className="max-h-56 space-y-1 overflow-y-auto pr-1 text-xs">
          <li>
            <button
              type="button"
              onClick={() => selectCategory("all")}
              className={`w-full rounded px-2 py-1 text-left ${
                activeCategory === "all"
                  ? "bg-amber-50 font-bold text-slate-900"
                  : "text-slate-700 hover:text-link"
              }`}
            >
              Any Department
            </button>
          </li>
          {facets.categories.map((c) => (
            <li key={c.name}>
              <button
                type="button"
                onClick={() => selectCategory(c.name)}
                className={`flex w-full items-center justify-between rounded px-2 py-1 text-left ${
                  activeCategory === c.name
                    ? "bg-amber-50 font-bold text-slate-900"
                    : "text-slate-700 hover:text-link"
                }`}
              >
                <span className="truncate">{c.name}</span>
                <span className="ml-2 text-[11px] text-slate-400">{c.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Customer Rating */}
      <div className="border-t border-slate-200 pt-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-900">
          Customer Reviews
        </h3>
        <div className="space-y-1">
          {[4, 3].map((stars) => (
            <button
              key={stars}
              type="button"
              onClick={() =>
                updateParams({ minRating: minRating === String(stars) ? "" : String(stars) })
              }
              className={`flex w-full items-center gap-1.5 rounded px-2 py-1 text-xs ${
                minRating === String(stars) ? "bg-amber-50 font-bold text-slate-900" : "text-slate-700 hover:text-link"
              }`}
            >
              <span className="flex text-accent">
                {[1, 2, 3, 4, 5].map((i) =>
                  i <= stars ? <FaStar key={i} /> : <FaRegStar key={i} />
                )}
              </span>
              <span>&amp; Up</span>
            </button>
          ))}
        </div>
      </div>

      {/* Brands */}
      {facets.brands.length > 0 && (
        <div className="border-t border-slate-200 pt-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-900">
            Brands
          </h3>
          <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1 text-xs">
            {facets.brands.map((b) => (
              <label key={b.name} className="flex cursor-pointer items-center gap-2 text-slate-700 hover:text-slate-900">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(b.name)}
                  onChange={() => toggleBrand(b.name)}
                  className="h-3.5 w-3.5 rounded accent-accent"
                />
                <span className="flex-1 truncate">{b.name}</span>
                <span className="text-[11px] text-slate-400">{b.count}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Price */}
      <div className="border-t border-slate-200 pt-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-900">
          Price
        </h3>
        <div className="space-y-1 text-xs">
          {PRICE_BUCKETS.map((b) => {
            const active = minPrice === b.min && maxPrice === b.max && (b.min || b.max);
            return (
              <button
                key={b.label}
                type="button"
                onClick={() =>
                  active
                    ? updateParams({ minPrice: "", maxPrice: "" })
                    : updateParams({ minPrice: b.min, maxPrice: b.max })
                }
                className={`block w-full rounded px-2 py-1 text-left ${
                  active ? "bg-amber-50 font-bold text-slate-900" : "text-slate-700 hover:text-link"
                }`}
              >
                {b.label}
              </button>
            );
          })}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParams({ minPrice: customMin, maxPrice: customMax });
          }}
          className="mt-2.5 flex items-center gap-1.5"
        >
          <input
            type="number"
            min="0"
            placeholder="₹ Min"
            value={customMin}
            onChange={(e) => setCustomMin(e.target.value)}
            className="w-20 rounded border border-slate-300 px-2 py-1 text-xs outline-none focus:border-accent"
          />
          <input
            type="number"
            min="0"
            placeholder="₹ Max"
            value={customMax}
            onChange={(e) => setCustomMax(e.target.value)}
            className="w-20 rounded border border-slate-300 px-2 py-1 text-xs outline-none focus:border-accent"
          />
          <button
            type="submit"
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
          >
            Go
          </button>
        </form>
      </div>

      {/* Discount */}
      <div className="border-t border-slate-200 pt-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-900">
          Discount
        </h3>
        <div className="space-y-1 text-xs">
          {DISCOUNT_BUCKETS.map((d) => (
            <button
              key={d.val}
              type="button"
              onClick={() =>
                updateParams({ minDiscount: minDiscount === d.val ? "" : d.val })
              }
              className={`block w-full rounded px-2 py-1 text-left ${
                minDiscount === d.val
                  ? "bg-amber-50 font-bold text-slate-900"
                  : "text-slate-700 hover:text-link"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-slate-200 pt-4">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={inStock === "true"}
            onChange={(e) => updateParams({ inStock: e.target.checked ? "true" : "" })}
            className="h-3.5 w-3.5 rounded accent-accent"
          />
          In Stock Only
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-4">
      {/* Top Results Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-2 text-slate-700">
          <span>
            {total > 0 ? `${startIdx}–${endIdx} of ${total.toLocaleString("en-IN")} results` : "0 results"}
          </span>
          {activeCategory !== "all" && (
            <span>
              in <strong className="text-slate-900">{activeCategory}</strong>
            </span>
          )}
          {q && (
            <span>
              for <strong className="text-accent">&ldquo;{q}&rdquo;</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="flex items-center gap-1.5 rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 lg:hidden"
          >
            <FaFilter size={11} /> Filters
          </button>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value }, false)}
            className="rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-accent"
          >
            <option value="">Sort by: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Avg. Customer Review</option>
            <option value="discount">Biggest Discount</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      {/* Active filter pills */}
      {hasActiveFilters && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {!routeCategory && activeCategory !== "all" && (
            <button
              type="button"
              onClick={() => selectCategory("all")}
              className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Dept: {activeCategory} <FaTimes size={10} />
            </button>
          )}
          {selectedBrands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => toggleBrand(b)}
              className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {b} <FaTimes size={10} />
            </button>
          ))}
          {(minPrice || maxPrice) && (
            <button
              type="button"
              onClick={() => updateParams({ minPrice: "", maxPrice: "" })}
              className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Price: {minPrice ? `₹${minPrice}` : "₹0"} – {maxPrice ? `₹${maxPrice}` : "Any"}{" "}
              <FaTimes size={10} />
            </button>
          )}
          {minRating && (
            <button
              type="button"
              onClick={() => updateParams({ minRating: "" })}
              className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {minRating}★ &amp; Up <FaTimes size={10} />
            </button>
          )}
          {minDiscount && (
            <button
              type="button"
              onClick={() => updateParams({ minDiscount: "" })}
              className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {minDiscount}%+ Off <FaTimes size={10} />
            </button>
          )}
          {inStock === "true" && (
            <button
              type="button"
              onClick={() => updateParams({ inStock: "" })}
              className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              In Stock <FaTimes size={10} />
            </button>
          )}
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-link hover:underline"
          >
            Clear all filters
          </button>
        </div>
      )}

      {/* Sidebar + Product Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        <aside className="hidden rounded-md border border-slate-200 bg-white p-4 lg:col-span-3 lg:block xl:col-span-2">
          {filterPanelContent}
        </aside>

        <div className="lg:col-span-9 xl:col-span-10">
          {loading ? (
            <Loader label="Loading products..." />
          ) : products.length === 0 ? (
            <div className="rounded-md border border-slate-200 bg-white py-20 text-center">
              <p className="text-base font-bold text-slate-800">No matching products found</p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing some filters or searching with broader keywords.
              </p>
              <Link
                to="/products"
                onClick={clearAllFilters}
                className="mt-4 inline-block rounded-full bg-cta-yellow px-5 py-2 text-xs font-bold text-slate-900 hover:bg-cta-yellow-hover"
              >
                Browse All Products
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      updateParams({ page: page - 1 }, false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <FaChevronLeft size={10} /> Previous
                  </button>

                  {Array.from({ length: Math.min(7, totalPages) }, (_, idx) => {
                    let pNum = idx + 1;
                    if (totalPages > 7 && page > 4) {
                      pNum = Math.min(totalPages - 6 + idx, page - 3 + idx);
                    }
                    return (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => {
                          updateParams({ page: pNum }, false);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`h-8 min-w-8 rounded border px-2.5 text-xs font-bold ${
                          page === pNum
                            ? "border-brand bg-brand text-white"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {pNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => {
                      updateParams({ page: page + 1 }, false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next <FaChevronRight size={10} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="h-full w-80 max-w-[85vw] overflow-y-auto bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-sm font-bold text-slate-900">Filter Products</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="text-slate-500 hover:text-slate-800"
              >
                <FaTimes />
              </button>
            </div>
            {filterPanelContent}
          </div>
        </div>
      )}
    </div>
  );
}
