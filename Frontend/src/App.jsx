import { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { useAuth } from "./store/authStore";
import { useWishlist } from "./store/wishlistStore";

import Navbar from "./components/Navbar";
import CategoryBar from "./components/CategoryBar";
import Footer from "./components/Footer";
import ChatWidget from "./components/ChatWidget";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import ProductList from "./pages/ProductList";
import ProductDetail from "./pages/ProductDetail";
import SearchResults from "./pages/SearchResults";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import Orders from "./pages/Orders";
import OrderTracking from "./pages/OrderTracking";
import Wishlist from "./pages/Wishlist";
import Login from "./pages/Login";
import Register from "./pages/Register";
import SellerPortal from "./pages/SellerPortal";
import NotFound from "./pages/NotFound";

export default function App() {
  const fetchMe = useAuth((s) => s.fetchMe);
  const user = useAuth((s) => s.user);
  const fetchWishlist = useWishlist((s) => s.fetch);
  const clearWishlist = useWishlist((s) => s.clear);
  const location = useLocation();

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  // Keep wishlist in sync with auth state
  useEffect(() => {
    if (user) fetchWishlist();
    else clearWishlist();
  }, [user, fetchWishlist, clearWishlist]);

  // Seller portal uses its own chrome (no customer navbar/footer/chat)
  if (location.pathname.startsWith("/seller")) {
    return (
      <Routes>
        <Route
          path="/seller"
          element={
            <ProtectedRoute roles={["seller", "admin"]}>
              <SellerPortal />
            </ProtectedRoute>
          }
        />
      </Routes>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <CategoryBar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<ProductList />} />
          <Route path="/category/:category" element={<ProductList />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <Checkout />
              </ProtectedRoute>
            }
          />
          <Route
            path="/order-success/:id"
            element={
              <ProtectedRoute>
                <OrderSuccess />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <Orders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/order/:id"
            element={
              <ProtectedRoute>
                <OrderTracking />
              </ProtectedRoute>
            }
          />
          <Route
            path="/wishlist"
            element={
              <ProtectedRoute>
                <Wishlist />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <ChatWidget />
    </div>
  );
}
