import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import client from "../api/client";
import { getHistory } from "../utils/history";
import ProductImage from "./ProductImage";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

export default function RecentlyViewed({ excludeId = null }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const ids = getHistory().filter((id) => String(id) !== String(excludeId));
    if (ids.length === 0) return;
    client
      .post("/products/by-ids", { ids: ids.slice(0, 10) })
      .then((r) => setItems(r.data.products || []))
      .catch(() => {});
  }, [excludeId]);

  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-3 py-3 sm:px-4">
      <div className="rounded-md bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Your Browsing History</h2>
          <span className="text-xs text-slate-400">Recently viewed items</span>
        </div>
        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-1">
          {items.map((p) => (
            <Link key={p._id} to={`/product/${p._id}`} className="group w-36 shrink-0">
              <div className="aspect-square overflow-hidden rounded bg-slate-50">
                <ProductImage
                  src={p.images?.[0]}
                  alt={p.title}
                  category={p.category}
                  className="h-full w-full object-cover transition group-hover:scale-105"
                />
              </div>
              <p className="mt-1.5 line-clamp-2 text-xs font-medium text-slate-800 group-hover:text-link">
                {p.title}
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{inr(p.price)}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
