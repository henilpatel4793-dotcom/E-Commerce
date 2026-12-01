import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../store/authStore";

const DEMO_ACCOUNTS = [
  { label: "Customer", email: "customer@shop.com", pass: "customer1234" },
  { label: "Seller", email: "seller@shop.com", pass: "seller1234" },
  { label: "Admin", email: "admin@shop.com", pass: "admin1234" },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [form, setForm] = useState({
    email: localStorage.getItem("shopzone-email") || "",
    password: "",
  });
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);

  const performLogin = async (email, password) => {
    setLoading(true);
    try {
      const u = await login(email, password);
      if (remember) localStorage.setItem("shopzone-email", email);
      else localStorage.removeItem("shopzone-email");
      toast.success(`Welcome, ${u.name.split(" ")[0]}!`);
      const dest =
        (u.role === "seller" || u.role === "admin") && from === "/" ? "/seller" : from;
      navigate(dest, { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    performLogin(form.email, form.password);
  };

  return (
    <div className="mx-auto flex max-w-sm flex-col px-4 py-10">
      <Link to="/" className="mb-4 text-center">
        <span className="text-2xl font-extrabold tracking-tight text-slate-900">
          Shop<span className="text-accent">Zone</span>
        </span>
        <span className="ml-0.5 text-xs font-bold text-slate-500">.in</span>
      </Link>

      <div className="rounded-lg border border-slate-300 bg-white p-6">
        <h1 className="text-2xl font-semibold text-slate-900">Sign in</h1>

        <form onSubmit={submit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-800">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded border border-slate-400 px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-amber-200"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-800">Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded border border-slate-400 px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-amber-200"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="accent-accent"
            />
            Keep me signed in
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-cta-yellow py-2 text-sm font-semibold text-slate-900 shadow-2xs hover:bg-cta-yellow-hover disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Continue"}
          </button>
        </form>

        {/* One-Click Demo Sign-In */}
        <div className="mt-5 border-t border-slate-200 pt-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Quick Demo Sign-In
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                type="button"
                disabled={loading}
                onClick={() => performLogin(acc.email, acc.pass)}
                className="rounded border border-slate-300 bg-slate-50 py-1.5 text-xs font-semibold text-slate-800 hover:border-accent hover:bg-amber-50"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 text-center">
        <p className="text-xs text-slate-500">New to ShopZone?</p>
        <Link
          to="/register"
          className="mt-2 block w-full rounded-full border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-800 shadow-2xs hover:bg-slate-50"
        >
          Create your ShopZone account
        </Link>
      </div>
    </div>
  );
}
