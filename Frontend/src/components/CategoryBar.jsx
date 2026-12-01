import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FaBars, FaTimes, FaUserCircle, FaChevronRight } from "react-icons/fa";
import { useAuth } from "../store/authStore";

const QUICK_DEPTS = [
  "Mobiles",
  "Laptops",
  "Audio",
  "Televisions",
  "Wearables",
  "Home Appliances",
  "Kitchen Appliances",
  "Fashion Apparel",
  "Footwear",
  "Books",
  "Gaming",
];

export default function CategoryBar({ categoryDetails = [] }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  const availableNames = new Set(categoryDetails.map((d) => d.name));
  const quickLinks = QUICK_DEPTS.filter((c) => availableNames.has(c));
  const fallbackLinks =
    quickLinks.length > 0 ? quickLinks : categoryDetails.slice(0, 10).map((d) => d.name);

  return (
    <>
      <div className="bg-subnav text-white">
        <div className="no-scrollbar mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-3 py-1.5 text-xs font-medium sm:px-4">
          {/* "All" Hamburger Drawer Trigger */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex shrink-0 items-center gap-1.5 rounded border border-transparent px-2.5 py-1 font-bold text-white hover:border-white"
          >
            <FaBars size={13} /> All
          </button>

          <Link
            to="/products?sort=discount&minDiscount=20"
            className="shrink-0 rounded border border-transparent px-2.5 py-1 font-semibold text-accent hover:border-white"
          >
            Today&apos;s Deals
          </Link>
          <Link
            to="/products?sort=rating"
            className="shrink-0 rounded border border-transparent px-2.5 py-1 hover:border-white"
          >
            Best Sellers
          </Link>
          <Link
            to="/products?sort=newest"
            className="shrink-0 rounded border border-transparent px-2.5 py-1 hover:border-white"
          >
            New Releases
          </Link>

          {fallbackLinks.map((c) => {
            const active = decodeURIComponent(location.pathname) === `/category/${c}`;
            return (
              <Link
                key={c}
                to={`/category/${encodeURIComponent(c)}`}
                className={`shrink-0 rounded border px-2.5 py-1 transition ${
                  active
                    ? "border-accent bg-white/10 font-semibold text-white"
                    : "border-transparent hover:border-white"
                }`}
              >
                {c}
              </Link>
            );
          })}

          <Link
            to={user?.role === "seller" || user?.role === "admin" ? "/seller" : "/register"}
            className="ml-auto shrink-0 rounded border border-transparent px-2.5 py-1 font-semibold text-slate-200 hover:border-white"
          >
            {user?.role === "seller" || user?.role === "admin" ? "Seller Central" : "Sell on ShopZone"}
          </Link>
        </div>
      </div>

      {/* All-Departments Slide-Over Menu */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/60" onClick={() => setDrawerOpen(false)}>
          <aside
            className="flex h-full w-80 max-w-[85vw] flex-col bg-white text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-subnav px-5 py-3.5 text-white">
              <Link
                to={user ? "/account" : "/login"}
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2.5 text-base font-bold"
              >
                <FaUserCircle size={22} />
                <span>Hello, {user ? user.name.split(" ")[0] : "sign in"}</span>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="rounded p-1 text-white/80 hover:text-white"
              >
                <FaTimes size={18} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              <div className="py-3">
                <p className="px-5 pb-1.5 text-sm font-bold text-slate-900">Trending</p>
                {[
                  { label: "Best Sellers", to: "/products?sort=rating" },
                  { label: "New Releases", to: "/products?sort=newest" },
                  { label: "Today's Deals", to: "/products?sort=discount&minDiscount=20" },
                ].map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className="block px-5 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="py-3">
                <p className="px-5 pb-1.5 text-sm font-bold text-slate-900">
                  Shop by Department ({categoryDetails.length})
                </p>
                {categoryDetails.map((d) => (
                  <Link
                    key={d.name}
                    to={`/category/${encodeURIComponent(d.name)}`}
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center justify-between px-5 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    <span>{d.name}</span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-400">
                      {d.count} <FaChevronRight size={10} />
                    </span>
                  </Link>
                ))}
              </div>

              <div className="py-3">
                <p className="px-5 pb-1.5 text-sm font-bold text-slate-900">Help &amp; Settings</p>
                <Link
                  to={user ? "/account" : "/login"}
                  onClick={() => setDrawerOpen(false)}
                  className="block px-5 py-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  Your Account
                </Link>
                <Link
                  to={user ? "/orders" : "/login"}
                  onClick={() => setDrawerOpen(false)}
                  className="block px-5 py-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  Returns &amp; Orders
                </Link>
                <Link
                  to={user?.role === "seller" || user?.role === "admin" ? "/seller" : "/register"}
                  onClick={() => setDrawerOpen(false)}
                  className="block px-5 py-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  Sell on ShopZone
                </Link>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
