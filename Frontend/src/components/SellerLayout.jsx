import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaStore,
  FaThLarge,
  FaBoxOpen,
  FaClipboardList,
  FaSignOutAlt,
  FaExternalLinkAlt,
  FaBell,
  FaComments,
  FaUndo,
} from "react-icons/fa";
import toast from "react-hot-toast";
import { useAuth } from "../store/authStore";
import client from "../api/client";

const NAV = [
  { key: "overview", label: "Dashboard", icon: <FaThLarge /> },
  { key: "products", label: "Products", icon: <FaBoxOpen /> },
  { key: "orders", label: "Orders", icon: <FaClipboardList /> },
  { key: "returns", label: "Return & Refund Requests", icon: <FaUndo /> },
  { key: "queries", label: "Customer Queries", icon: <FaComments /> },
];

const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

// Shared editorial dashboard chrome that mirrors the storefront theme.
export default function SellerLayout({
  active,
  onNav,
  pendingOrders = 0,
  pendingQueries = 0,
  pendingReturns = 0,
  children,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";

  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const bellRef = useRef(null);
  const prevUnread = useRef(0);

  const fetchNotifs = async (announce = false) => {
    try {
      const { data } = await client.get("/notifications");
      setNotifs(data.notifications);
      setUnread(data.unread);
      if (announce && data.unread > prevUnread.current) {
        toast.success("🔔 New order received!");
      }
      prevUnread.current = data.unread;
    } catch {
      /* ignore */
    }
  };

  // Initial load + poll every 25s for new orders
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchNotifs();
    const id = setInterval(() => fetchNotifs(true), 25000);
    return () => clearInterval(id);
  }, []);

  // Close panel on outside click
  useEffect(() => {
    const h = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setPanelOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const openPanel = async () => {
    const next = !panelOpen;
    setPanelOpen(next);
    if (next && unread > 0) {
      try {
        await client.patch("/notifications/read");
        setUnread(0);
        prevUnread.current = 0;
      } catch {
        /* ignore */
      }
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out");
    navigate("/");
  };

  const NavBtn = ({ item }) => (
    <button
      onClick={() => onNav(item.key)}
      className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
        active === item.key
          ? "bg-brand text-white"
          : "text-slate-300 hover:bg-white/10 hover:text-white"
      }`}
    >
      <span className="text-base">{item.icon}</span>
      <span className={active === item.key ? "text-white" : "text-black"}>{item.label}</span>
      {item.key === "orders" && pendingOrders > 0 && (
        <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-xs text-white">
          {pendingOrders}
        </span>
      )}
      {item.key === "queries" && pendingQueries > 0 && (
        <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-amber-500 px-1 text-xs text-white">
          {pendingQueries}
        </span>
      )}
      {item.key === "returns" && pendingReturns > 0 && (
        <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-xs text-white">
          {pendingReturns}
        </span>
      )}
    </button>
  );

  return (
    <div className="min-h-screen bg-bg-soft">
      {/* Top bar */}
      <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-brand/10 bg-white/95 px-4 py-3 text-brand shadow-sm backdrop-blur">
        <Link to="/seller" className="flex items-center gap-2 font-extrabold text-brand">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-cream">
            <FaStore size={15} />
          </span>
          StyleNest <span className="text-accent">{isAdmin ? "Admin" : "Seller"}</span>
        </Link>

        <div className="ml-auto flex items-center gap-3 text-sm">
          {/* Notification bell */}
          <div className="relative" ref={bellRef}>
            <button
              onClick={openPanel}
              className="relative grid h-9 w-9 place-items-center rounded-lg bg-brand/10 text-brand hover:bg-brand/20"
              aria-label="Notifications"
            >
              <FaBell size={15} />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-xs font-bold">
                  {unread}
                </span>
              )}
            </button>

            <AnimatePresence>
              {panelOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute right-0 mt-2 w-80 max-w-[85vw] overflow-hidden rounded-xl border border-brand/10 bg-white text-slate-800 shadow-2xl"
                >
                  <div className="border-b border-slate-100 px-4 py-3 font-semibold">
                    Notifications
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifs.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-slate-400">
                        No notifications yet.
                      </p>
                    ) : (
                      notifs.map((n) => (
                        <button
                          key={n._id}
                          onClick={() => {
                            onNav("orders");
                            setPanelOpen(false);
                          }}
                          className={`flex w-full flex-col items-start gap-0.5 border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50 ${
                            n.read ? "" : "bg-brand/5"
                          }`}
                        >
                          <span className="flex w-full items-center justify-between">
                            <span className="text-sm font-semibold text-slate-800">{n.title}</span>
                            <span className="text-[11px] text-slate-400">{timeAgo(n.createdAt)}</span>
                          </span>
                          <span className="text-xs text-slate-500">{n.message}</span>
                        </button>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link
            to="/"
            className="hidden items-center gap-1.5 rounded-lg border border-brand/15 px-3 py-1.5 text-brand/70 hover:bg-brand/5 sm:flex"
          >
            <FaExternalLinkAlt size={11} /> View Store
          </Link>
          <span className="hidden items-center gap-1.5 text-slate-300 sm:flex">
            {user?.name}
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                isAdmin ? "bg-accent/15 text-accent" : "bg-brand/10 text-brand"
              }`}
            >
              {isAdmin ? "Admin" : "Seller"}
            </span>
          </span>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-cream hover:bg-brand-dark"
          >
            <FaSignOutAlt size={12} /> Logout
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 lg:px-6">
        {/* Sidebar (desktop) */}
        <aside className="hidden w-60 shrink-0 md:block">
          <div className="sticky top-20 space-y-1 rounded-3xl border border-brand/10 bg-white p-3 shadow-sm">
            {NAV.map((item) => (
              <NavBtn key={item.key} item={item} />
            ))}
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1">
          <div className="mb-4 flex gap-2 overflow-x-auto rounded-2xl border border-brand/10 bg-white p-2 shadow-sm md:hidden">
            {NAV.map((item) => (
              <NavBtn key={item.key} item={item} />
            ))}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
