import { Link } from "react-router-dom";

export default function Footer() {
  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className="mt-10 text-slate-300">
      {/* Classic "Back to top" bar */}
      <button
        type="button"
        onClick={scrollTop}
        className="w-full bg-[#37475a] py-3.5 text-center text-xs font-semibold text-white transition hover:bg-[#485769]"
      >
        Back to top
      </button>

      {/* Main links */}
      <div className="bg-subnav">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <h4 className="text-sm font-bold text-white">Shop by Department</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              <li><Link to="/category/Mobiles" className="hover:underline">Mobiles &amp; Smartphones</Link></li>
              <li><Link to="/category/Laptops" className="hover:underline">Laptops &amp; Computers</Link></li>
              <li><Link to="/category/Audio" className="hover:underline">Headphones &amp; Audio</Link></li>
              <li><Link to="/category/Home%20Appliances" className="hover:underline">Home &amp; Kitchen</Link></li>
              <li><Link to="/category/Fashion%20Apparel" className="hover:underline">Fashion &amp; Footwear</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white">Deals &amp; Highlights</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              <li><Link to="/products?sort=discount&minDiscount=20" className="hover:underline">Today&apos;s Deals</Link></li>
              <li><Link to="/products?sort=rating" className="hover:underline">Best Sellers</Link></li>
              <li><Link to="/products?sort=newest" className="hover:underline">New Releases</Link></li>
              <li><Link to="/products?maxPrice=999" className="hover:underline">Under ₹999 Store</Link></li>
              <li><Link to="/products" className="hover:underline">Browse Full Catalog</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white">Make Money with Us</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              <li><Link to="/register" className="hover:underline">Sell on ShopZone</Link></li>
              <li><Link to="/seller" className="hover:underline">Seller Central Dashboard</Link></li>
              <li><Link to="/login" className="hover:underline">Merchant Sign In</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white">Let Us Help You</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              <li><Link to="/account" className="hover:underline">Your Account</Link></li>
              <li><Link to="/orders" className="hover:underline">Returns Centre &amp; Orders</Link></li>
              <li><Link to="/wishlist" className="hover:underline">Your Wish List</Link></li>
              <li><Link to="/cart" className="hover:underline">Shopping Cart</Link></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom brand strip */}
      <div className="border-t border-white/10 bg-brand py-6 text-center">
        <Link to="/" className="inline-flex items-baseline">
          <span className="text-lg font-extrabold text-white">
            Shop<span className="text-accent">Zone</span>
          </span>
          <span className="ml-0.5 text-xs text-slate-400">.in</span>
        </Link>
        <p className="mt-2 text-xs text-slate-400">
          © {new Date().getFullYear()} ShopZone Marketplace · Free Delivery above ₹499 · Easy 7-Day Returns
        </p>
      </div>
    </footer>
  );
}
