import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaArrowRight,
  FaTruck,
  FaUndoAlt,
  FaLock,
  FaHeadset,
} from "react-icons/fa";
import client from "../api/client";
import ProductCard from "../components/ProductCard";
import BannerCarousel from "../components/BannerCarousel";
import DealsOfTheDay from "../components/DealsOfTheDay";
import RecommendedForYou from "../components/RecommendedForYou";
import Loader from "../components/Loader";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await client.get("/products", {
          params: { limit: 24, sort: "rating" },
        });
        setProducts(data.products);
      } finally {
        setLoading(false);
      }
    })();
    client.get("/products/categories").then((r) => setCategories(r.data.categories)).catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero */}
      <BannerCarousel />

      {/* Shop by category — editorial image grid */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
                Shop By Category
              </p>
              <h2 className="font-display mt-2 text-3xl font-medium text-brand sm:text-4xl">
                Find Your Perfect Style
              </h2>
            </div>
            <Link to="/products" className="flex items-center gap-1.5 text-sm font-medium text-brand">
              View All Categories <FaArrowRight size={11} />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.slice(0, 4).map((c) => {
              const p = products.find((x) => x.category === c && x.images?.[0]);
              return (
                <Link
                  key={c}
                  to={`/category/${encodeURIComponent(c)}`}
                  className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-2xl bg-peach"
                >
                  {p?.images?.[0] && (
                    <img
                      src={p.images[0]}
                      alt={c}
                      className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-linear-to-t from-brand/70 via-brand/5 to-transparent" />
                  <div className="relative p-5 text-cream">
                    <p className="text-base font-medium">{c}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-cream/80">
                      Explore Now <FaArrowRight size={10} />
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Promo banners */}
      <section className="mx-auto grid max-w-7xl gap-5 px-4 pb-16 sm:grid-cols-2 sm:px-6">
        <div className="group relative flex h-52 items-center overflow-hidden rounded-2xl bg-cream px-8">
          {products[2]?.images?.[0] && (
            <img
              src={products[2].images[0]}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-25 transition duration-500 group-hover:scale-105"
            />
          )}
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand/50">
              Limited Time Offer
            </p>
            <h3 className="font-display mt-2 text-2xl font-medium leading-tight text-brand sm:text-3xl">
              Spring Sale
              <br />
              Up to 50% Off
            </h3>
            <Link
              to="/products"
              className="mt-5 inline-block rounded-full bg-brand px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-cream transition group-hover:bg-brand-dark"
            >
              Shop The Sale
            </Link>
          </div>
        </div>
        <div className="group relative flex h-52 items-center overflow-hidden rounded-2xl bg-brand px-8">
          {products[5]?.images?.[0] && (
            <img
              src={products[5].images[0]}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-30 transition duration-500 group-hover:scale-105"
            />
          )}
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
              New Arrivals
            </p>
            <h3 className="font-display mt-2 text-2xl font-medium leading-tight text-cream sm:text-3xl">
              Fresh Styles
              <br />
              Just Landed
            </h3>
            <Link
              to="/products?sort=newest"
              className="mt-5 inline-block rounded-full bg-cream px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-brand transition group-hover:bg-white"
            >
              Explore New In
            </Link>
          </div>
        </div>
      </section>

      {/* Best sellers */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
              Best Sellers
            </p>
            <h2 className="font-display mt-2 text-3xl font-medium text-brand sm:text-4xl">
              Our Most Loved Picks
            </h2>
          </div>
          <Link to="/products" className="flex items-center gap-1.5 text-sm font-medium text-brand">
            View All Products <FaArrowRight size={11} />
          </Link>
        </div>
        {loading ? (
          <Loader />
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
            {products.slice(0, 6).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Trust strip */}
      <section className="border-y border-brand/10 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:grid-cols-4 sm:px-6">
          {[
            { icon: <FaTruck />, t: "Free Shipping", s: "On orders over ₹999" },
            { icon: <FaUndoAlt />, t: "Easy Returns", s: "30-day returns" },
            { icon: <FaLock />, t: "Secure Payment", s: "100% protected" },
            { icon: <FaHeadset />, t: "24/7 Support", s: "We're here to help" },
          ].map((f) => (
            <div key={f.t} className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-cream text-brand">
                {f.icon}
              </span>
              <div className="leading-tight">
                <p className="text-sm font-semibold text-brand">{f.t}</p>
                <p className="text-xs text-brand/45">{f.s}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recommended for you (browsing-history based) */}
      <RecommendedForYou />

      {/* Deals of the Day */}
      {!loading && <DealsOfTheDay products={products} />}

      {/* Newsletter */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid overflow-hidden rounded-2xl bg-peach sm:grid-cols-2">
          <div className="relative hidden min-h-[280px] sm:block">
            {products[8]?.images?.[0] && (
              <img
                src={products[8].images[0]}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </div>
          <div className="flex flex-col justify-center px-8 py-12 sm:px-12">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
              Get 10% Off Your First Order
            </p>
            <h2 className="font-display mt-2 text-3xl font-medium text-brand">Join Our Style List</h2>
            <p className="mt-2 text-sm text-brand/60">
              Sign up for exclusive offers, new arrivals, and style inspiration.
            </p>
            <form
              onSubmit={(e) => e.preventDefault()}
              className="mt-6 flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="email"
                required
                placeholder="Enter your email"
                className="flex-1 rounded-full border border-brand/15 bg-white px-5 py-3 text-sm outline-none focus:border-brand"
              />
              <button className="rounded-full bg-brand px-6 py-3 text-sm font-semibold text-cream transition hover:bg-brand-dark">
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
