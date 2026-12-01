import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
    if (form.password.length < 8) {
      return toast.error("Passwords must be at least 8 characters.");
    }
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
    <div className="mx-auto flex max-w-sm flex-col px-4 py-10">
      <Link to="/" className="mb-4 text-center">
        <span className="text-2xl font-extrabold tracking-tight text-slate-900">
          Shop<span className="text-accent">Zone</span>
        </span>
        <span className="ml-0.5 text-xs font-bold text-slate-500">.in</span>
      </Link>

      <div className="rounded-lg border border-slate-300 bg-white p-6">
        <h1 className="text-2xl font-semibold text-slate-900">Create Account</h1>

        <form onSubmit={submit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-800">Your name</label>
            <input
              required
              placeholder="First and last name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded border border-slate-400 px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800">Email</label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded border border-slate-400 px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800">Password</label>
            <input
              type="password"
              required
              placeholder="At least 8 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded border border-slate-400 px-3 py-2 text-sm outline-none focus:border-accent"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Passwords must be at least 8 characters.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800">Account type</label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {[
                { v: "customer", label: "Customer Account" },
                { v: "seller", label: "Seller Account" },
              ].map((r) => (
                <button
                  type="button"
                  key={r.v}
                  onClick={() => setForm({ ...form, role: r.v })}
                  className={`rounded border py-2 text-xs font-semibold ${
                    form.role === r.v
                      ? "border-accent bg-amber-50 text-slate-900"
                      : "border-slate-300 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-cta-yellow py-2 text-sm font-semibold text-slate-900 shadow-2xs hover:bg-cta-yellow-hover disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create your ShopZone account"}
          </button>
        </form>

        <p className="mt-5 border-t border-slate-200 pt-4 text-xs text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-link hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
