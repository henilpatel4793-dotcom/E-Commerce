import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../store/authStore";
import Loader from "./Loader";

// Guards routes. Optional `roles` restricts to seller/admin etc.
export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h2 className="text-2xl font-bold text-slate-800">403 — No Permission</h2>
        <p className="mt-2 text-slate-500">
          You do not have permission to access this page.
        </p>
      </div>
    );
  }
  return children;
}
