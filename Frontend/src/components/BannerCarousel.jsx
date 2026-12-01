import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

const SLIDES = [
  {
    badge: "GREAT ELECTRONICS SALE",
    title: "Starting ₹9,999 | Latest Smartphones & Laptops",
    subtitle: "No-cost EMI options, FREE doorstep delivery & assured 7-day replacement.",
    cta: "Shop Mobiles & Laptops",
    to: "/category/Mobiles",
    bg: "from-[#131921] via-[#1f2f46] to-[#232f3e]",
    img: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80",
  },
  {
    badge: "BLOCKBUSTER DEALS",
    title: "Up to 40% Off | Headphones, Smartwatches & Audio",
    subtitle: "Top brands including Sony, Bose, Apple, Samsung & JBL at unbeatable prices.",
    cta: "Explore Audio Deals",
    to: "/category/Audio",
    bg: "from-[#1b2838] via-[#243b55] to-[#141e30]",
    img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80",
  },
  {
    badge: "HOME & KITCHEN UPGRADE",
    title: "Under ₹2,999 | Smart Home & Kitchen Essentials",
    subtitle: "Use code WELCOME10 for an extra 10% instant discount at checkout.",
    cta: "Shop Home & Kitchen",
    to: "/category/Kitchen%20Appliances",
    bg: "from-[#1f2937] via-[#334155] to-[#0f172a]",
    img: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=80",
  },
  {
    badge: "FASHION & FOOTWEAR",
    title: "Minimum 25% Off | Sneakers, Apparel & Watches",
    subtitle: "Fresh styles across top footwear, bags, ethnic & everyday fashion brands.",
    cta: "Explore Fashion",
    to: "/category/Footwear",
    bg: "from-[#27272a] via-[#3f3f46] to-[#18181b]",
    img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=80",
  },
];

export default function BannerCarousel() {
  const [idx, setIdx] = useState(0);

  const step = useCallback((d) => {
    setIdx((prev) => (prev + d + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    const id = setInterval(() => step(1), 5500);
    return () => clearInterval(id);
  }, [step]);

  const s = SLIDES[idx];

  return (
    <section className="relative mx-auto max-w-[1440px] overflow-hidden">
      <div className={`relative bg-linear-to-r ${s.bg} text-white transition-colors duration-500`}>
        <div className="grid min-h-[280px] items-center gap-6 px-8 py-8 sm:min-h-[340px] sm:px-14 md:grid-cols-12 md:pb-24">
          <div className="z-10 md:col-span-7">
            <span className="inline-block rounded bg-accent px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider text-brand">
              {s.badge}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold leading-tight sm:text-4xl">
              {s.title}
            </h1>
            <p className="mt-2.5 max-w-xl text-sm text-slate-200 sm:text-base">{s.subtitle}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to={s.to}
                className="rounded-full bg-cta-yellow px-6 py-2.5 text-sm font-bold text-slate-900 shadow-sm hover:bg-cta-yellow-hover"
              >
                {s.cta}
              </Link>
              <Link
                to="/products?sort=discount&minDiscount=20"
                className="rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
              >
                View All Deals
              </Link>
            </div>
          </div>

          <div className="hidden justify-end md:col-span-5 md:flex">
            <img
              src={s.img}
              alt={s.title}
              className="h-56 w-full max-w-md rounded-xl object-cover shadow-2xl ring-1 ring-white/15"
            />
          </div>
        </div>

        {/* Left / Right arrows */}
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous banner"
          className="absolute left-2 top-1/2 z-20 grid h-12 w-9 -translate-y-1/2 place-items-center rounded border border-transparent text-white/80 hover:border-white hover:bg-black/20 hover:text-white"
        >
          <FaChevronLeft size={18} />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next banner"
          className="absolute right-2 top-1/2 z-20 grid h-12 w-9 -translate-y-1/2 place-items-center rounded border border-transparent text-white/80 hover:border-white hover:bg-black/20 hover:text-white"
        >
          <FaChevronRight size={18} />
        </button>

        {/* Bottom fade into light-gray canvas */}
        <div className="pointer-events-none hidden h-16 bg-linear-to-b from-transparent to-bg-soft md:block" />
      </div>
    </section>
  );
}
