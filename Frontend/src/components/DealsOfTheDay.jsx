import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import client from "../api/client";
import ProductImage from "./ProductImage";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const pad = (n) => String(n).padStart(2, "0");

const getRemaining = () => {
  const now = new Date();
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const diff = Math.max(0, end - now);
  return {
    h: Math.floor(diff / 3.6e6),
    m: Math.floor((diff % 3.6e6) / 6e4),
    s: Math.floor((diff % 6e4) / 1000),
  };
};

export default function DealsOfTheDay() {
  const [deals, setDeals] = useState([]);
  const [t, setT] = useState(getRemaining());

  useEffect(() => {
    client
      .get("/products/deals", { params: { limit: 14 } })
      .then((r) => setDeals(r.data.products || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const id = setInterval(() => setT(getRemaining()), 1000);
    return () => clearInterval(id);
  }, []);

  if (deals.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-3 py-3 sm:px-4">
      <div className="rounded-md bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Today&apos;s Deals</h2>
            <span className="rounded bg-deal/10 px-2.5 py-1 text-xs font-bold text-deal">
              Ends in {pad(t.h)}h : {pad(t.m)}m : {pad(t.s)}s
            </span>
          </div>
          <Link
            to="/products?sort=discount&minDiscount=20"
            className="text-sm font-medium text-link hover:underline"
          >
            See all deals
          </Link>
        </div>

        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
          {deals.map((p) => {
            const off =
              p.discountPct ||
              (p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0);
            return (
              <Link
                key={p._id}
                to={`/product/${p._id}`}
                className="group w-44 shrink-0 sm:w-48"
              >
                <div className="aspect-square overflow-hidden rounded bg-slate-50 p-2">
                  <ProductImage
                    src={p.images?.[0]}
                    alt={p.title}
                    category={p.category}
                    className="h-full w-full rounded object-cover transition group-hover:scale-105"
                  />
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="rounded-xs bg-deal px-1.5 py-0.5 text-xs font-bold text-white">
                    {off}% off
                  </span>
                  <span className="text-xs font-bold text-deal">Limited time deal</span>
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-base font-bold text-slate-900">{inr(p.price)}</span>
                  {p.mrp > p.price && (
                    <span className="text-xs text-slate-400 line-through">{inr(p.mrp)}</span>
                  )}
                </div>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-700 group-hover:text-link">
                  {p.title}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
