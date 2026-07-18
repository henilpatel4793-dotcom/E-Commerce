import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { FaStore, FaEnvelope, FaLock } from "react-icons/fa";
import toast from "react-hot-toast";
import { useAuth } from "../store/authStore";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";
  const [form, setForm] = useState({
    email: localStorage.getItem("homemart-email") || "",
    password: "",
  });
  const [remember, setRemember] = useState(
    localStorage.getItem("homemart-email") ? true : true
  );
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(form.email, form.password);
      // Remember the email for next time (session itself persists via secure cookie)
      if (remember) localStorage.setItem("homemart-email", form.email);
      else localStorage.removeItem("homemart-email");
      toast.success("Welcome back!");
      const dest =
        (u.role === "seller" || u.role === "admin") && from === "/" ? "/seller" : from;
      navigate(dest, { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bg-white p-8 shadow-sm"
      >
        <div className="mb-6 flex flex-col items-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand text-white">
            <FaStore size={20} />
          </span>
          <h1 className="mt-3 text-2xl font-bold text-slate-800">Welcome back</h1>
          <p className="text-sm text-slate-400">Log in to your StyleNest account</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="flex items-center rounded-lg border border-slate-200 px-3 focus-within:border-brand">
            <FaEnvelope className="text-slate-400" />
            <input
              type="email"
              required
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
            />
          </div>
          <div className="flex items-center rounded-lg border border-slate-200 px-3 focus-within:border-brand">
            <FaLock className="text-slate-400" />
            <input
              type="password"
              required
              placeholder="Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 accent-brand"
            />
            Remember me (stay logged in)
          </label>

          <button
            disabled={loading}
            className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Log In"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          New here?{" "}
          <Link to="/register" className="font-semibold text-brand">
            Create an account
          </Link>
        </p>

        <div className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          <p className="font-semibold">Demo accounts (after seeding):</p>
          <p>customer@shop.com / customer1234</p>
          <p>seller@shop.com / seller1234</p>
          <p>admin@shop.com / admin1234</p>
        </div>
      </motion.div>
    </div>
  );
}
