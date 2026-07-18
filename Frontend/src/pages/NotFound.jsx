import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-28 text-center">
      <h1 className="text-7xl font-extrabold text-brand">404</h1>
      <h2 className="mt-2 text-xl font-bold text-slate-700">Page not found</h2>
      <p className="mt-1 text-slate-400">
        The page you're looking for doesn't exist or was moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark"
      >
        Back to Home
      </Link>
    </div>
  );
}
