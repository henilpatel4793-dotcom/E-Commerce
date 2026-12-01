import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaTag, FaCopy, FaTruck, FaShieldAlt, FaUndo, FaHeadset } from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { useAuth } from "../store/authStore";
import ProductCard from "../components/ProductCard";
import ProductImage from "../components/ProductImage";
import BannerCarousel from "../components/BannerCarousel";
import DealsOfTheDay from "../components/DealsOfTheDay";
import RecommendedForYou from "../components/RecommendedForYou";
import RecentlyViewed from "../components/RecentlyViewed";
import Loader from "../components/Loader";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

export default function Home({ categoryDetails = [] }) {
  const user = useAuth((s) => s.user);
  const [featured, setFeatured] = useState([]);
  const [techPicks, setTechPicks] = useState([]);
  const [homePicks, setHomePicks] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      client.get("/products", { params: { limit: 12, sort: "rating", inStock: "true" } }),
      client.get("/products", { params: { category: "Mobiles", limit: 4, sort: "rating" } }),
      client.get("/products", { params: { category: "Home Appliances", limit: 4, sort: "rating" } }),
      client.get("/coupons/active").catch(() => ({ data: { coupons: [] } })),
    ])
      .then(([featRes, techRes, homeRes, coupRes]) => {
        setFeatured(featRes.data.products || []);
        setTechPicks(techRes.data.products || []);
        setHomePicks(homeRes.data.products || []);
        setCoupons(coupRes.data.coupons || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code);
    toast.success(`Copied promo code: ${code}`);
  };

  const quadDepts = categoryDetails.slice(0, 4);

  return (
    <div className="pb-6">
      {/* Hero Banner */}
      <BannerCarousel />

      {/* 4-Card Amazon Bento Grid */}
      <section className="relative z-10 mx-auto max-w-[1440px] px-3 pt-3 sm:px-4 md:-mt-16 md:pt-0">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Shop by Department */}
          <div className="flex flex-col justify-between rounded-md bg-white p-4 shadow-xs">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Shop Top Departments</h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {quadDepts.map((d) => (
                  <Link
                    key={d.name}
                    to={`/category/${encodeURIComponent(d.name)}`}
                    className="group"
                  >
                    <div className="aspect-square overflow-hidden rounded bg-slate-100">
                      <ProductImage
                        src={d.image}
                        alt={d.name}
                        category={d.name}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-slate-800 group-hover:text-link">
                      {d.name}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
            <Link to="/products" className="mt-3 text-xs font-semibold text-link hover:underline">
              See all {categoryDetails.length || 28} departments
            </Link>
          </div>

          {/* Card 2: Smartphones & Tech */}
          <div className="flex flex-col justify-between rounded-md bg-white p-4 shadow-xs">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Top Picks in Mobiles</h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {techPicks.slice(0, 4).map((p) => (
                  <Link key={p._id} to={`/product/${p._id}`} className="group">
                    <div className="aspect-square overflow-hidden rounded bg-slate-100">
                      <ProductImage
                        src={p.images?.[0]}
                        alt={p.title}
                        category={p.category}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-slate-800 group-hover:text-link">
                      {p.title}
                    </p>
                    <p className="text-xs font-bold text-slate-900">{inr(p.price)}</p>
                  </Link>
                ))}
              </div>
            </div>
            <Link
              to="/category/Mobiles"
              className="mt-3 text-xs font-semibold text-link hover:underline"
            >
              Explore all smartphones
            </Link>
          </div>

          {/* Card 3: Appliances for your home */}
          <div className="flex flex-col justify-between rounded-md bg-white p-4 shadow-xs">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Appliances for Your Home</h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {homePicks.slice(0, 4).map((p) => (
                  <Link key={p._id} to={`/product/${p._id}`} className="group">
                    <div className="aspect-square overflow-hidden rounded bg-slate-100">
                      <ProductImage
                        src={p.images?.[0]}
                        alt={p.title}
                        category={p.category}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-slate-800 group-hover:text-link">
                      {p.title}
                    </p>
                    <p className="text-xs font-bold text-slate-900">{inr(p.price)}</p>
                  </Link>
                ))}
              </div>
            </div>
            <Link
              to="/category/Home%20Appliances"
              className="mt-3 text-xs font-semibold text-link hover:underline"
            >
              See more home upgrades
            </Link>
          </div>

          {/* Card 4: Sign-in + Live Promo Codes */}
          <div className="flex flex-col justify-between gap-3">
            <div className="rounded-md bg-white p-4 shadow-xs">
              {user ? (
                <>
                  <h2 className="text-lg font-bold text-slate-900">
                    Welcome back, {user.name.split(" ")[0]}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Track packages, manage addresses, or reorder your favourites anytime.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link
                      to="/orders"
                      className="rounded-md border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Your Orders
                    </Link>
                    <Link
                      to="/account"
                      className="rounded-md border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Your Account
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-lg font-bold text-slate-900">
                    Sign in for your best experience
                  </h2>
                  <Link
                    to="/login"
                    className="mt-3 block w-full rounded-full bg-cta-yellow py-2 text-center text-xs font-bold text-slate-900 hover:bg-cta-yellow-hover"
                  >
                    Sign in securely
                  </Link>
                  <p className="mt-2 text-center text-xs text-slate-500">
                    New customer?{" "}
                    <Link to="/register" className="font-semibold text-link hover:underline">
                      Start here
                    </Link>
                  </p>
                </>
              )}
            </div>

            {/* Active Promo Coupons Box */}
            <div className="flex-1 rounded-md bg-white p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <FaTag className="text-accent" /> Active Checkout Coupons
              </div>
              <div className="mt-2.5 space-y-2">
                {coupons.slice(0, 3).map((c) => (
                  <div
                    key={c.code}
                    className="flex items-center justify-between gap-2 rounded border border-dashed border-amber-300 bg-amber-50/50 px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900">{c.code}</p>
                      <p className="truncate text-[11px] text-slate-600">{c.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCode(c.code)}
                      className="flex shrink-0 items-center gap-1 rounded bg-white px-2 py-1 text-[11px] font-semibold text-link shadow-2xs hover:bg-slate-50"
                    >
                      <FaCopy size={10} /> Copy
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Today's Deals Strip */}
      <DealsOfTheDay />

      {/* Department Strip Chips */}
      {categoryDetails.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-3 py-3 sm:px-4">
          <div className="rounded-md bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Browse All Categories</h2>
              <Link to="/products" className="text-sm font-medium text-link hover:underline">
                View full catalog
              </Link>
            </div>
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {categoryDetails.map((d) => (
                <Link
                  key={d.name}
                  to={`/category/${encodeURIComponent(d.name)}`}
                  className="group flex w-28 shrink-0 flex-col items-center rounded-md border border-slate-100 bg-slate-50/60 p-2.5 text-center transition hover:border-accent hover:bg-white"
                >
                  <div className="h-16 w-16 overflow-hidden rounded-full bg-white shadow-2xs">
                    <ProductImage
                      src={d.image}
                      alt={d.name}
                      category={d.name}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </div>
                  <p className="mt-2 line-clamp-1 text-xs font-semibold text-slate-800 group-hover:text-link">
                    {d.name}
                  </p>
                  <span className="text-[11px] text-slate-400">{d.count} items</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers Grid */}
      <section className="mx-auto max-w-[1440px] px-3 py-3 sm:px-4">
        <div className="rounded-md bg-white p-4 shadow-xs sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              Best Sellers Across ShopZone
            </h2>
            <Link
              to="/products?sort=rating"
              className="text-sm font-medium text-link hover:underline"
            >
              See more
            </Link>
          </div>
          {loading ? (
            <Loader />
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {featured.slice(0, 12).map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Personalized Recommendations */}
      <RecommendedForYou />

      {/* Browsing History */}
      <RecentlyViewed />

      {/* Value & Trust Bar */}
      <section className="mx-auto max-w-[1440px] px-3 pt-3 sm:px-4">
        <div className="grid grid-cols-2 gap-4 rounded-md bg-white p-5 shadow-xs sm:grid-cols-4">
          {[
            { icon: <FaTruck />, title: "Fast & Free Delivery", sub: "Free shipping on orders above ₹499" },
            { icon: <FaUndo />, title: "Easy 7-Day Returns", sub: "Hassle-free doorstep pickup & refund" },
            { icon: <FaShieldAlt />, title: "100% Genuine Products", sub: "Quality checked & brand warranted" },
            { icon: <FaHeadset />, title: "24×7 Customer Care", sub: "Order tracking & instant support" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-50 text-accent">
                {item.icon}
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900 sm:text-sm">{item.title}</p>
                <p className="text-[11px] text-slate-500">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
