import { useState, useRef, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FaSearch, FaHistory, FaTimes, FaTag } from "react-icons/fa";
import client from "../api/client";
import ProductImage from "./ProductImage";

const RECENT_KEY = "shopzone-recent-searches";
const TRENDING = [
  "Apple iPhone",
  "Laptops",
  "Wireless Headphones",
  "Smart Watch",
  "Running Shoes",
  "4K Smart TV",
];

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

const readRecent = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
  } catch {
    return [];
  }
};

export default function SearchBar({ className = "", categories = [] }) {
  const [searchParams] = useSearchParams();
  const urlQ = searchParams.get("q") || "";
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  const [query, setQuery] = useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setQuery(urlQ);
  }

  const [dept, setDept] = useState("all");
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState(readRecent);
  const [suggestions, setSuggestions] = useState({ products: [], categories: [], brands: [] });
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Debounced live autocomplete
  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) return;
    const timer = setTimeout(() => {
      client
        .get("/products/suggest", { params: { q, category: dept !== "all" ? dept : undefined } })
        .then((r) => setSuggestions(r.data))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [query, dept, open]);

  const executeSearch = (rawTerm, overrideCategory) => {
    const term = String(rawTerm ?? query).trim();
    const chosenCat = overrideCategory ?? dept;
    setOpen(false);

    if (!term && chosenCat && chosenCat !== "all") {
      navigate(`/category/${encodeURIComponent(chosenCat)}`);
      return;
    }
    if (!term) {
      navigate("/products");
      return;
    }

    const updated = [term, ...readRecent().filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    setRecent(updated);

    const params = new URLSearchParams();
    params.set("q", term);
    if (chosenCat && chosenCat !== "all") params.set("category", chosenCat);
    navigate(`/products?${params.toString()}`);
  };

  const removeRecent = (term, e) => {
    e.stopPropagation();
    const list = readRecent().filter((x) => x !== term);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    setRecent(list);
  };

  const hasLiveMatches =
    suggestions.products.length > 0 ||
    suggestions.categories.length > 0 ||
    suggestions.brands.length > 0;

  return (
    <div className={`relative ${className}`} ref={ref}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          executeSearch(query);
        }}
        className="flex h-10 w-full overflow-hidden rounded-md bg-white focus-within:ring-2 focus-within:ring-accent"
      >
        {/* Department selector */}
        <select
          aria-label="Search department"
          value={dept}
          onChange={(e) => setDept(e.target.value)}
          className="hidden max-w-36 border-r border-slate-300 bg-slate-100 px-2.5 text-xs font-medium text-slate-700 outline-none hover:bg-slate-200 sm:block"
        >
          <option value="all">All</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {/* Search input */}
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search ShopZone.in — Mobiles, Laptops, Shoes, Books & more"
          className="min-w-0 flex-1 bg-white px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />

        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="px-2 text-slate-400 hover:text-slate-700"
            aria-label="Clear search"
          >
            <FaTimes size={13} />
          </button>
        )}

        {/* Signature orange search button */}
        <button
          type="submit"
          aria-label="Search"
          className="grid w-11 shrink-0 place-items-center bg-[#febd69] text-brand transition hover:bg-[#f3a847]"
        >
          <FaSearch size={16} />
        </button>
      </form>

      {/* Autocomplete / Recent / Trending Dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-[440px] overflow-y-auto rounded-md border border-slate-200 bg-white text-slate-900 shadow-2xl">
          {query.trim().length >= 2 && hasLiveMatches ? (
            <div>
              {/* Department & Brand quick chips */}
              {(suggestions.categories.length > 0 || suggestions.brands.length > 0) && (
                <div className="flex flex-wrap gap-1.5 border-b border-slate-100 px-3 py-2.5">
                  {suggestions.categories.map((c) => (
                    <button
                      key={`cat-${c}`}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(`/category/${encodeURIComponent(c)}`);
                      }}
                      className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-amber-100"
                    >
                      <FaTag size={10} className="text-accent" /> in {c}
                    </button>
                  ))}
                  {suggestions.brands.map((b) => (
                    <button
                      key={`brand-${b}`}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(`/products?brand=${encodeURIComponent(b)}`);
                      }}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-amber-100"
                    >
                      Brand: {b}
                    </button>
                  ))}
                </div>
              )}

              {/* Matching products */}
              <div className="divide-y divide-slate-100">
                {suggestions.products.map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate(`/product/${p._id}`);
                    }}
                    className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50"
                  >
                    <ProductImage
                      src={p.images?.[0]}
                      alt={p.title}
                      category={p.category}
                      className="h-10 w-10 shrink-0 rounded border border-slate-100 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{p.title}</p>
                      <p className="text-xs text-slate-500">
                        {p.brand ? `${p.brand} · ` : ""}in {p.category}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-slate-900">{inr(p.price)}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => executeSearch(query)}
                className="flex w-full items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50 py-2 text-xs font-semibold text-link hover:underline"
              >
                <FaSearch size={11} /> See all results for &ldquo;{query.trim()}&rdquo;
              </button>
            </div>
          ) : (
            <div>
              {recent.length > 0 && (
                <div className="border-b border-slate-100 py-1">
                  <p className="px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Recent Searches
                  </p>
                  {recent.map((q) => (
                    <div
                      key={q}
                      onClick={() => executeSearch(q)}
                      className="group flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-slate-50"
                    >
                      <FaHistory className="text-slate-400" size={12} />
                      <span className="flex-1 truncate text-sm text-slate-700">{q}</span>
                      <button
                        type="button"
                        onClick={(e) => removeRecent(q, e)}
                        className="text-slate-400 hover:text-red-500"
                        aria-label={`Remove ${q}`}
                      >
                        <FaTimes size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="py-1.5">
                <p className="px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Popular Searches
                </p>
                {TRENDING.map((q) => (
                  <div
                    key={q}
                    onClick={() => executeSearch(q)}
                    className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-slate-50"
                  >
                    <FaSearch className="text-slate-400" size={12} />
                    <span className="text-sm text-slate-700">{q}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
