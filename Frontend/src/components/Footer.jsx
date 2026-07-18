import { FaInstagram, FaFacebookF, FaPinterestP, FaTiktok, FaArrowRight } from "react-icons/fa";

export default function Footer() {
  return (
    <footer className="mt-16 bg-brand-dark text-cream/70">
      {/* Link columns */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:grid-cols-2 sm:px-6 md:grid-cols-5">
        <div className="md:col-span-2">
          <div className="flex flex-col leading-none">
            <span className="font-display text-2xl font-medium text-cream">
              Style<span className="italic text-accent">Nest</span>
            </span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.3em] text-cream/40">
              Fashion
            </span>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream/50">
            Timeless fashion for every moment. Designed with you in mind — AI-powered
            recommendations, smart search, and picks that fit your life.
          </p>
          <div className="mt-5 flex items-center gap-3">
            {[FaInstagram, FaFacebookF, FaPinterestP, FaTiktok].map((Icon, i) => (
              <span
                key={i}
                className="grid h-9 w-9 place-items-center rounded-full border border-cream/15 text-cream/60 transition hover:border-accent hover:text-accent"
              >
                <Icon size={13} />
              </span>
            ))}
          </div>
        </div>

        {[
          { h: "Shop", items: ["All Products", "New Arrivals", "Best Sellers", "Sale"] },
          { h: "Customer Care", items: ["Contact Us", "Shipping & Delivery", "Returns & Exchanges", "Track Order"] },
          { h: "About Us", items: ["Our Story", "Careers", "Press", "Store Locator"] },
        ].map((col) => (
          <div key={col.h}>
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-cream">{col.h}</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/50">
              {col.items.map((i) => (
                <li key={i} className="cursor-pointer transition hover:text-accent">
                  {i}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Newsletter strip */}
      <div className="border-t border-cream/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h5 className="text-xs font-semibold uppercase tracking-[0.2em] text-cream">Stay Connected</h5>
            <p className="mt-1 text-sm text-cream/50">
              Sign up for updates and get 10% off your first order.
            </p>
          </div>
          <form onSubmit={(e) => e.preventDefault()} className="flex w-full max-w-sm">
            <input
              type="email"
              required
              placeholder="Enter your email"
              className="w-full rounded-l-full border border-cream/15 bg-transparent px-5 py-2.5 text-sm text-cream outline-none placeholder:text-cream/40 focus:border-accent"
            />
            <button className="grid shrink-0 place-items-center rounded-r-full bg-accent px-4 text-brand">
              <FaArrowRight size={13} />
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-cream/10 py-4 text-center text-xs text-cream/40">
        © {new Date().getFullYear()} StyleNest. Built with the MERN stack + Groq AI.
      </div>
    </footer>
  );
}
