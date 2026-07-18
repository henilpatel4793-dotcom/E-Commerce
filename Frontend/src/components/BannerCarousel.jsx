import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FaArrowRight, FaPlay, FaTruck, FaUndoAlt, FaLock } from "react-icons/fa";
import client from "../api/client";

// Editorial split hero — text left, full-bleed image right, numbered slide index.
const baseBanners = [
  {
    eyebrow: "New Collection",
    title: "Elevate Your Everyday Style",
    subtitle: "Discover timeless pieces crafted for comfort, designed for elegance, made for you.",
    cta: "Shop Now",
    category: "Fashion",
    to: "/category/Fashion",
  },
  {
    eyebrow: "Trending Now",
    title: "Effortless Looks, Made Easy",
    subtitle: "Curated edits that take you from desk to dinner without a second thought.",
    cta: "Shop Now",
    category: "Electronics",
    to: "/category/Electronics",
  },
  {
    eyebrow: "New Arrivals",
    title: "Fresh Styles Just Landed",
    subtitle: "The season's most-wanted pieces, ready to wear and ready to love.",
    cta: "Shop Now",
    category: "Home",
    to: "/category/Home",
  },
];

export default function BannerCarousel() {
  const [index, setIndex] = useState(0);
  const [banners, setBanners] = useState(baseBanners);

  useEffect(() => {
    client
      .get("/products", { params: { limit: 48, sort: "rating" } })
      .then(({ data }) => {
        const withImg = baseBanners.map((b) => {
          const p = data.products.find((x) => x.category === b.category && x.images?.[0]);
          return { ...b, img: p?.images?.[0] };
        });
        setBanners(withImg);
      })
      .catch(() => {});
  }, []);

  const paginate = useCallback((d) => {
    setIndex((i) => (i + d + baseBanners.length) % baseBanners.length);
  }, []);

  useEffect(() => {
    const id = setInterval(() => paginate(1), 5000);
    return () => clearInterval(id);
  }, [paginate]);

  const b = banners[index];

  return (
    <section className="bg-bg-soft">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-0 md:grid-cols-2">
        {/* Text column */}
        <div className="flex flex-col justify-center px-6 py-14 sm:px-10 lg:px-16">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4 }}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
                {b.eyebrow}
              </p>
              <h1 className="font-display mt-3 text-4xl font-medium leading-[1.08] text-brand sm:text-5xl lg:text-6xl">
                {b.title}
              </h1>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-brand/60 sm:text-base">
                {b.subtitle}
              </p>
              <div className="mt-8 flex items-center gap-6">
                <Link
                  to={b.to}
                  className="inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3.5 text-sm font-medium text-cream transition hover:bg-brand-dark"
                >
                  Shop Now <FaArrowRight size={12} />
                </Link>
                <button className="flex items-center gap-3 text-sm font-medium text-brand">
                  <span className="grid h-9 w-9 place-items-center rounded-full border border-brand/30">
                    <FaPlay size={10} />
                  </span>
                  Watch Lookbook
                </button>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Trust row */}
          <div className="mt-14 flex flex-wrap gap-8 border-t border-brand/10 pt-6">
            {[
              { icon: <FaTruck />, t: "Free Shipping", s: "On orders over ₹999" },
              { icon: <FaUndoAlt />, t: "Easy Returns", s: "30-day returns" },
              { icon: <FaLock />, t: "Secure Payment", s: "100% protected" },
            ].map((f) => (
              <div key={f.t} className="flex items-center gap-2.5">
                <span className="text-brand/50">{f.icon}</span>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-brand">{f.t}</p>
                  <p className="text-[11px] text-brand/45">{f.s}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Image column */}
        <div className="relative h-72 overflow-hidden sm:h-96 md:h-auto md:min-h-[520px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="absolute inset-0 bg-peach"
            >
              {b.img && (
                <img src={b.img} alt={b.title} className="h-full w-full object-cover" />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Numbered slide index */}
          <div className="absolute right-5 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-3 text-xs font-medium text-cream/80 md:flex">
            {banners.map((_, i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                className={`transition ${i === index ? "text-cream" : "text-cream/50 hover:text-cream/80"}`}
              >
                {String(i + 1).padStart(2, "0")}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
