import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaMagic, FaSearch, FaHistory, FaTimes } from "react-icons/fa";

const KEY = "homemart-recent";
const TRENDING = ["mobiles", "shoes", "t shirts", "laptops", "watches", "headphones"];

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};

// AI search box with a recent-history dropdown (removable) + trending suggestions.
export default function SearchBar({ className = "" }) {
  const [query, setQuery] = useState("");
  const [openD, setOpenD] = useState(false);
  const [recent, setRecent] = useState(read());
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const h = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpenD(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const go = (q) => {
    const t = q.trim();
    if (!t) return;
    const list = [t, ...read().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 8);
    localStorage.setItem(KEY, JSON.stringify(list));
    setRecent(list);
    setQuery("");
    setOpenD(false);
    navigate(`/search?q=${encodeURIComponent(t)}`);
  };

  const remove = (q, e) => {
    e.stopPropagation();
    const list = read().filter((x) => x !== q);
    localStorage.setItem(KEY, JSON.stringify(list));
    setRecent(list);
  };

  return (
    <div className={`relative ${className}`} ref={ref}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(query);
        }}
      >
        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 focus-within:border-brand">
          <span className="pl-3 text-brand">
            <FaMagic />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setOpenD(true)}
            placeholder="AI search — try 'cheap running shoes under 2000'"
            className="w-full bg-transparent px-3 py-2 text-sm outline-none"
          />
          <button type="submit" className="px-4 text-slate-500 hover:text-brand">
            <FaSearch />
          </button>
        </div>
      </form>

      {openD && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-slate-100 bg-white shadow-xl">
          {recent.length > 0 && (
            <div className="border-b border-slate-100 py-1">
              {recent.map((q) => (
                <div
                  key={q}
                  onClick={() => go(q)}
                  className="group flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-slate-50"
                >
                  <FaHistory className="text-slate-300" />
                  <span className="flex-1 truncate text-sm text-slate-600">{q}</span>
                  <button
                    onClick={(e) => remove(q, e)}
                    className="text-slate-300 opacity-0 transition hover:text-red-500 group-hover:opacity-100"
                    aria-label={`Remove ${q}`}
                  >
                    <FaTimes size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="py-1">
            <p className="px-4 pb-1 pt-1.5 text-xs font-semibold text-slate-400">Trending</p>
            {TRENDING.map((q) => (
              <div
                key={q}
                onClick={() => go(q)}
                className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-slate-50"
              >
                <FaSearch className="text-slate-300" size={13} />
                <span className="text-sm text-slate-600">{q}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
