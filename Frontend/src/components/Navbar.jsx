import { Link, useNavigate } from "react-router-dom";
import {
  FaUser,
  FaHeart,
  FaSignOutAlt,
  FaBoxOpen,
  FaChevronDown,
  FaHeadset,
  FaBell,
  FaInfoCircle,
  FaDownload,
  FaUserCircle,
  FaStore,
  FaExchangeAlt,
  FaPhoneAlt,
} from "react-icons/fa";
import toast from "react-hot-toast";
import { useAuth } from "../store/authStore";
import { useWishlist } from "../store/wishlistStore";
import Dropdown from "./Dropdown";
import CartPreview from "./CartPreview";
import SearchBar from "./SearchBar";

export default function Navbar() {
  const { user, logout } = useAuth();
  const wishCount = useWishlist((s) => s.count());
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out");
    navigate("/");
  };

  const soon = () => toast("Coming soon 🙂");

  const itemCls =
    "flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-slate-deep hover:bg-cream/60";

  return (
    <header className="sticky top-0 z-40 border-b border-brand/10 bg-bg-soft/95 backdrop-blur">
      {/* Top utility row */}
      <div className="hidden border-b border-brand/10 bg-brand text-cream/80 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-[11px] font-medium uppercase tracking-[0.15em]">
          <nav className="flex items-center gap-6">
            <Link to="/products" className="transition hover:text-accent">Shop</Link>
            <Link to="/products" className="transition hover:text-accent">Deals</Link>
            <Link to="/products?sort=newest" className="transition hover:text-accent">New Arrivals</Link>
            <button onClick={soon} className="transition hover:text-accent">Brands</button>
            <button onClick={soon} className="transition hover:text-accent">Inspiration</button>
          </nav>
          <div className="flex items-center gap-2 normal-case tracking-normal text-cream/70">
            <FaPhoneAlt size={10} />
            <span>Support: (123) 456-7890</span>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-4">
        {/* Logo — minimal editorial wordmark */}
        <Link to="/" className="flex shrink-0 flex-col leading-none">
          <span className="text-[10px] font-medium uppercase tracking-[0.35em] text-brand/60">
            Fashion
          </span>
          <span className="font-display text-2xl font-medium tracking-tight text-brand">
            Style<span className="italic text-accent">Nest</span>
          </span>
        </Link>

        {/* AI Smart Search with history */}
        <SearchBar className="hidden flex-1 md:block" />

        {/* Actions */}
        <nav className="ml-auto flex items-center gap-1">
          {/* Account */}
          {user ? (
            <Dropdown
              triggerClassName="flex items-center gap-2 rounded-full px-2 py-2 text-sm font-medium text-brand hover:bg-cream/60"
              trigger={
                <>
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-cream text-brand">
                    <FaUser size={13} />
                  </span>
                  <span className="hidden max-w-24 truncate sm:block">{user.name}</span>
                  <FaChevronDown size={10} className="hidden text-brand/40 sm:block" />
                </>
              }
            >
              <div className="border-b border-brand/10 px-4 py-3">
                <p className="text-sm font-semibold text-brand">{user.name}</p>
                <p className="truncate text-xs text-brand/50">{user.email}</p>
              </div>
              <Link to="/orders" className={itemCls}>
                <FaBoxOpen className="text-brand/40" /> My Orders
              </Link>
              <Link to="/wishlist" className={itemCls}>
                <FaHeart className="text-brand/40" /> Wishlist
              </Link>
              {(user.role === "seller" || user.role === "admin") && (
                <Link to="/seller" className={itemCls}>
                  <FaStore className="text-brand/40" /> Seller Dashboard
                </Link>
              )}
              <button onClick={handleLogout} className={`${itemCls} text-red-700 hover:bg-red-50`}>
                <FaSignOutAlt /> Logout
              </button>
            </Dropdown>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-brand hover:bg-cream/60"
            >
              <FaUserCircle className="text-brand/40" /> Login
            </Link>
          )}

          {/* More */}
          <Dropdown
            triggerClassName="hidden items-center gap-1 rounded-full px-3 py-2 text-sm font-medium text-brand hover:bg-cream/60 sm:flex"
            trigger={
              <>
                More <FaChevronDown size={10} className="text-brand/40" />
              </>
            }
          >
            <button onClick={soon} className={itemCls}>
              <FaHeadset className="text-brand/40" /> 24×7 Customer Care
            </button>
            <button onClick={soon} className={itemCls}>
              <FaBell className="text-brand/40" /> Notification Preferences
            </button>
            <Link to="/register" className={itemCls}>
              <FaStore className="text-brand/40" /> Become a Seller
            </Link>
            <button onClick={soon} className={itemCls}>
              <FaInfoCircle className="text-brand/40" /> About Us
            </button>
            <button onClick={soon} className={itemCls}>
              <FaDownload className="text-brand/40" /> Download App
            </button>
          </Dropdown>

          {/* Compare (visual parity with reference nav) */}
          <button
            onClick={soon}
            className="hidden h-10 w-10 place-items-center rounded-full text-brand/70 hover:bg-cream/60 sm:grid"
            aria-label="compare"
          >
            <FaExchangeAlt />
          </button>

          {/* Wishlist (quick) with count badge */}
          <Link
            to="/wishlist"
            className="relative grid h-10 w-10 place-items-center rounded-full text-brand/70 hover:bg-cream/60"
            aria-label="wishlist"
          >
            <FaHeart />
            {wishCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-cream">
                {wishCount}
              </span>
            )}
          </Link>

          {/* Cart with price preview */}
          <CartPreview />
        </nav>
      </div>

      {/* Mobile search */}
      <div className="px-4 pb-3 md:hidden">
        <SearchBar />
      </div>
    </header>
  );
}
