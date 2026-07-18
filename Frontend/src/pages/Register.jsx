import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FaStore, FaUser, FaEnvelope, FaLock } from "react-icons/fa";
import toast from "react-hot-toast";
import { useAuth } from "../store/authStore";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "customer",
  });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) return toast.error("Password must be 8+ characters");
    setLoading(true);
    try {
      const u = await register(form);
      toast.success("Account created!");
      navigate(u.role === "seller" ? "/seller" : "/");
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
          <h1 className="mt-3 text-2xl font-bold text-slate-800">Create account</h1>
          <p className="text-sm text-slate-400">Join StyleNest today</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="flex items-center rounded-lg border border-slate-200 px-3 focus-within:border-brand">
            <FaUser className="text-slate-400" />
            <input
              required
              placeholder="Full name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
            />
          </div>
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
              placeholder="Password (min 8 chars)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-slate-600">I want to:</label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[
                { v: "customer", label: "Shop products" },
                { v: "seller", label: "Sell products" },
              ].map((r) => (
                <button
                  type="button"
                  key={r.v}
                  onClick={() => setForm({ ...form, role: r.v })}
                  className={`rounded-lg border-2 py-2 text-sm font-medium ${
                    form.role === r.v
                      ? "border-brand bg-brand/5 text-brand"
                      : "border-slate-200 text-slate-500"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <button
            disabled={loading}
            className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand">
            Log in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
