import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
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
  { key: "products", label: "Inventory", icon: <FaBoxOpen /> },
  { key: "orders", label: "Orders", icon: <FaClipboardList /> },
  { key: "returns", label: "Returns & Refunds", icon: <FaUndo /> },
  { key: "queries", label: "Customer Support", icon: <FaComments /> },
];

const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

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

  useEffect(() => {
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
    const id = setInterval(fetchNotifs, 25000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const h = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setPanelOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const openPanel = () => {
    const next = !panelOpen;
    setPanelOpen(next);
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

  const badgeFor = (key) => {
    if (key === "orders" && pendingOrders > 0) return pendingOrders;
    if (key === "returns" && pendingReturns > 0) return pendingReturns;
    if (key === "queries" && pendingQueries > 0) return pendingQueries;
    return 0;
  };

  return (
    <div className="min-h-screen bg-bg-soft">
      {/* Top Seller Central Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-brand text-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-baseline">
              <span className="text-xl font-extrabold text-white">
                Shop<span className="text-accent">Zone</span>
              </span>
              <span className="ml-2 rounded bg-white/10 px-2 py-0.5 text-xs font-bold text-accent">
                {isAdmin ? "Admin Console" : "Seller Central"}
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 sm:flex"
            >
              View Storefront <FaExternalLinkAlt size={10} />
            </Link>

            {/* Notifications */}
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={openPanel}
                className="relative grid h-9 w-9 place-items-center rounded border border-white/15 text-white hover:bg-white/10"
              >
                <FaBell size={15} />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-extrabold text-brand">
                    {unread}
                  </span>
                )}
              </button>

              {panelOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 shadow-2xl">
                  <div className="border-b border-slate-100 px-4 py-2.5 text-xs font-bold">
                    Seller Notifications
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {notifs.length === 0 ? (
                      <p className="py-8 text-center text-xs text-slate-400">No notifications</p>
                    ) : (
                      notifs.slice(0, 12).map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() => {
                            setPanelOpen(false);
                            onNav("orders");
                          }}
                          className="block w-full px-4 py-2.5 text-left hover:bg-slate-50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-800">{n.title}</p>
                            <span className="text-[10px] text-slate-400">
                              {timeAgo(n.createdAt)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-red-500/20 hover:text-white"
            >
              <FaSignOutAlt /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-5 px-3 py-5 sm:px-4 md:grid-cols-12">
        {/* Sidebar */}
        <aside className="md:col-span-3 lg:col-span-2">
          <nav className="flex gap-1.5 overflow-x-auto rounded-md border border-slate-200 bg-white p-2 md:flex-col">
            {NAV.map((item) => {
              const b = badgeFor(item.key);
              const isAct = active === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNav(item.key)}
                  className={`flex shrink-0 items-center gap-2.5 rounded px-3 py-2 text-xs font-semibold transition ${
                    isAct
                      ? "bg-brand text-white"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                  {b > 0 && (
                    <span className="ml-auto rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-extrabold text-brand">
                      {b}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <section className="md:col-span-9 lg:col-span-10">{children}</section>
      </div>
    </div>
  );
}
