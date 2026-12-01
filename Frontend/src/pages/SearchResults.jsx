import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

// Redirect `/search?q=...` seamlessly into the unified faceted `/products?q=...` catalog view
export default function SearchResults() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const q = params.get("q") || "";
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products", { replace: true });
  }, [params, navigate]);

  return null;
}
