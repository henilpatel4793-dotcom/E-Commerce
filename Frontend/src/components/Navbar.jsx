import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaMapMarkerAlt,
  FaHeart,
  FaSignOutAlt,
  FaBoxOpen,
  FaChevronDown,
  FaBell,
  FaUserCircle,
  FaStore,
  FaTimes,
  FaCog,
} from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { useAuth } from "../store/authStore";
import { useWishlist } from "../store/wishlistStore";
import { useLocationStore } from "../store/locationStore";
import Dropdown from "./Dropdown";
import CartPreview from "./CartPreview";
import SearchBar from "./SearchBar";

const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export default function Navbar({ categories = [] }) {
  const { user, logout } = useAuth();
  const wishCount = useWishlist((s) => s.count());
  const { city, pincode, setLocation } = useLocationStore();
  const navigate = useNavigate();

  // Location modal
  const [locOpen, setLocOpen] = useState(false);
  const [locForm, setLocForm] = useState({ city, pincode });

  // Customer & Seller Notifications Bell
  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  // Sync delivery location with user's default saved address when signing in
  useEffect(() => {
    const def = user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];
    if (def?.city && def?.pincode) {
      setLocation({ city: def.city, pincode: def.pincode });
    }
  }, [user, setLocation]);

  useEffect(() => {
    if (!user) return;
    const fetchNotifs = () => {
      client
        .get("/notifications")
        .then(({ data }) => {
          setNotifs(data.notifications || []);
          setUnread(data.unread || 0);
        })
        .catch(() => {});
    };
    fetchNotifs();
    const id = setInterval(fetchNotifs, 30000);
    return () => clearInterval(id);
  }, [user]);

  const visibleNotifs = user ? notifs : [];
  const visibleUnread = user ? unread : 0;

  useEffect(() => {
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const toggleNotifs = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && unread > 0) {
      setUnread(0);
      client.patch("/notifications/read").catch(() => {});
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Signed out");
    navigate("/");
  };

  const saveLocation = (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(locForm.pincode)) {
      return toast.error("Please enter a valid 6-digit pincode");
    }
    setLocation({
      city: locForm.city.trim() || "India",
      pincode: locForm.pincode,
    });
    setLocOpen(false);
    toast.success(`Delivery location updated to ${locForm.pincode}`);
  };

  const itemCls =
    "flex w-full items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100";

  const firstName = user?.name?.split(" ")[0] || "Sign in";

  return (
    <>
      <header className="sticky top-0 z-40 bg-brand text-white shadow-sm">
        <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
          {/* Logo */}
          <Link
            to="/"
            className="flex shrink-0 items-baseline rounded border border-transparent px-2 py-1.5 hover:border-white"
          >
            <span className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              Shop<span className="text-accent">Zone</span>
            </span>
            <span className="ml-0.5 text-xs font-semibold text-slate-300">.in</span>
          </Link>

          {/* Deliver To */}
          <button
            type="button"
            onClick={() => {
              setLocForm({ city, pincode });
              setLocOpen(true);
            }}
            className="hidden shrink-0 items-center gap-1.5 rounded border border-transparent px-2 py-1 text-left hover:border-white lg:flex"
          >
            <FaMapMarkerAlt className="mt-2 text-white" size={14} />
            <div className="leading-tight">
              <p className="text-[11px] text-slate-300">
                Delivering to {city} {pincode}
              </p>
              <p className="text-xs font-bold text-white">Update location</p>
            </div>
          </button>

          {/* Center Search Bar */}
          <SearchBar className="hidden flex-1 md:block" categories={categories} />

          {/* Right Action Cluster */}
          <nav className="ml-auto flex items-center gap-1 sm:gap-1.5">
            {/* Account & Lists */}
            {user ? (
              <Dropdown
                triggerClassName="flex flex-col items-start rounded border border-transparent px-2.5 py-1 text-left leading-tight hover:border-white"
                trigger={
                  <>
                    <span className="text-[11px] text-slate-200">Hello, {firstName}</span>
                    <span className="flex items-center gap-1 text-xs font-bold text-white">
                      Account &amp; Lists <FaChevronDown size={9} className="text-slate-300" />
                    </span>
                  </>
                }
              >
                <div className="border-b border-slate-100 px-4 py-3 text-slate-900">
                  <p className="text-sm font-bold">{user.name}</p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
                <Link to="/account" className={itemCls}>
                  <FaCog className="text-slate-400" /> Your Account &amp; Addresses
                </Link>
                <Link to="/orders" className={itemCls}>
                  <FaBoxOpen className="text-slate-400" /> Your Orders
                </Link>
                <Link to="/wishlist" className={itemCls}>
                  <FaHeart className="text-slate-400" /> Your Wish List
                  {wishCount > 0 && (
                    <span className="ml-auto rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-800">
                      {wishCount}
                    </span>
                  )}
                </Link>
                {(user.role === "seller" || user.role === "admin") && (
                  <Link to="/seller" className={`${itemCls} font-semibold text-link`}>
                    <FaStore /> {user.role === "admin" ? "Admin Console" : "Seller Central"}
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className={`${itemCls} border-t border-slate-100 text-red-600 hover:bg-red-50`}
                >
                  <FaSignOutAlt /> Sign Out
                </button>
              </Dropdown>
            ) : (
              <Link
                to="/login"
                className="flex flex-col items-start rounded border border-transparent px-2.5 py-1 leading-tight hover:border-white"
              >
                <span className="text-[11px] text-slate-200">Hello, sign in</span>
                <span className="flex items-center gap-1 text-xs font-bold text-white">
                  <FaUserCircle className="sm:hidden" /> Account &amp; Lists
                </span>
              </Link>
            )}

            {/* Returns & Orders */}
            <Link
              to={user ? "/orders" : "/login"}
              className="hidden flex-col items-start rounded border border-transparent px-2.5 py-1 leading-tight hover:border-white sm:flex"
            >
              <span className="text-[11px] text-slate-200">Returns</span>
              <span className="text-xs font-bold text-white">&amp; Orders</span>
            </Link>

            {/* Notifications Bell (logged-in users) */}
            {user && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={toggleNotifs}
                  aria-label="Notifications"
                  className="relative grid h-9 w-9 place-items-center rounded border border-transparent text-white hover:border-white"
                >
                  <FaBell size={16} />
                  {visibleUnread > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-extrabold text-brand">
                      {visibleUnread > 9 ? "9+" : visibleUnread}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 top-full z-50 mt-1 w-80 overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                      <span className="text-sm font-bold">Notifications</span>
                      <Link
                        to="/orders"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-medium text-link hover:underline"
                      >
                        View orders
                      </Link>
                    </div>
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                      {visibleNotifs.length === 0 ? (
                        <p className="py-8 text-center text-xs text-slate-400">
                          No notifications yet. Order updates will appear here.
                        </p>
                      ) : (
                        visibleNotifs.slice(0, 12).map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.orderId) navigate(`/order/${n.orderId}`);
                            }}
                            className="block w-full px-4 py-2.5 text-left hover:bg-slate-50"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                              <span className="shrink-0 text-[10px] text-slate-400">
                                {timeAgo(n.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Wishlist quick link */}
            <Link
              to={user ? "/wishlist" : "/login"}
              aria-label="Wishlist"
              className="relative hidden h-9 w-9 place-items-center rounded border border-transparent text-white hover:border-white sm:grid"
            >
              <FaHeart size={16} />
              {wishCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-extrabold text-brand">
                  {wishCount}
                </span>
              )}
            </Link>

            {/* Cart */}
            <CartPreview />
          </nav>
        </div>

        {/* Mobile Search Bar */}
        <div className="px-3 pb-2.5 md:hidden">
          <SearchBar categories={categories} />
        </div>
      </header>

      {/* Delivery Location Modal */}
      {locOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-sm overflow-hidden rounded-lg bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-900">Choose your location</h3>
              <button
                type="button"
                onClick={() => setLocOpen(false)}
                className="text-slate-500 hover:text-slate-800"
              >
                <FaTimes />
              </button>
            </div>
            <form onSubmit={saveLocation} className="space-y-3 p-4">
              <p className="text-xs text-slate-600">
                Delivery options and delivery speeds may vary for different locations.
              </p>
              {user?.addresses?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Your saved addresses:</p>
                  {user.addresses.slice(0, 3).map((a, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setLocation({ city: a.city, pincode: a.pincode });
                        setLocOpen(false);
                        toast.success(`Delivering to ${a.city} ${a.pincode}`);
                      }}
                      className="block w-full rounded border border-slate-200 p-2 text-left text-xs hover:border-accent hover:bg-amber-50/40"
                    >
                      <span className="font-bold text-slate-800">{a.fullName || user.name}</span> —{" "}
                      {a.line1}, {a.city} {a.pincode}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <input
                  value={locForm.city}
                  onChange={(e) => setLocForm({ ...locForm, city: e.target.value })}
                  placeholder="City (e.g. Mumbai)"
                  className="rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                />
                <input
                  value={locForm.pincode}
                  onChange={(e) =>
                    setLocForm({
                      ...locForm,
                      pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                    })
                  }
                  placeholder="6-digit Pincode"
                  maxLength={6}
                  inputMode="numeric"
                  className="rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-cta-yellow py-2 text-sm font-semibold text-slate-900 hover:bg-cta-yellow-hover"
              >
                Apply
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
