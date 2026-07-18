import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaBolt, FaArrowRight } from "react-icons/fa";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const pad = (n) => String(n).padStart(2, "0");

// Time left until end of today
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

const TimeBox = ({ v }) => (
  <span className="grid h-7 w-7 place-items-center rounded bg-brand text-xs font-bold text-cream">
    {pad(v)}
  </span>
);

export default function DealsOfTheDay({ products = [] }) {
  const [t, setT] = useState(getRemaining());

  useEffect(() => {
    const id = setInterval(() => setT(getRemaining()), 1000);
    return () => clearInterval(id);
  }, []);

  // Top discounted products
  const deals = products
    .filter((p) => p.mrp && p.mrp > p.price)
    .map((p) => ({ ...p, off: Math.round(((p.mrp - p.price) / p.mrp) * 100) }))
    .sort((a, b) => b.off - a.off)
    .slice(0, 12);

  if (deals.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8">
      <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800 sm:text-xl">
              <FaBolt className="text-accent" /> Deals of the Day
            </h2>
            <div className="flex items-center gap-1">
              <span className="mr-1 hidden text-xs font-medium text-slate-400 sm:block">
                Ends in
              </span>
              <TimeBox v={t.h} />
              <span className="font-bold text-slate-400">:</span>
              <TimeBox v={t.m} />
              <span className="font-bold text-slate-400">:</span>
              <TimeBox v={t.s} />
            </div>
          </div>
          <Link
            to="/products"
            className="flex items-center gap-1 text-sm font-medium text-brand"
          >
            View all <FaArrowRight size={12} />
          </Link>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
          {deals.map((p) => (
            <Link
              key={p._id}
              to={`/product/${p._id}`}
              className="group w-40 shrink-0 sm:w-44"
            >
              <div className="relative overflow-hidden rounded-xl bg-slate-100">
                <img
                  src={p.images?.[0]}
                  alt={p.title}
                  loading="lazy"
                  className="aspect-square w-full object-cover transition group-hover:scale-105"
                />
                <span className="absolute left-2 top-2 rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-brand">
                  {p.off}% OFF
                </span>
              </div>
              <p className="mt-2 line-clamp-1 text-sm font-medium text-slate-700">
                {p.title}
              </p>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">{inr(p.price)}</span>
                <span className="text-xs text-slate-400 line-through">{inr(p.mrp)}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
