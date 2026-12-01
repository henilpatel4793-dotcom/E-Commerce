import { useEffect, useState, lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import Navbar from "./components/Navbar";
import CategoryBar from "./components/CategoryBar";
import Footer from "./components/Footer";
import ChatWidget from "./components/ChatWidget";
import ProtectedRoute from "./components/ProtectedRoute";
import Loader from "./components/Loader";

import { useAuth } from "./store/authStore";
import { useWishlist } from "./store/wishlistStore";
import client from "./api/client";

// Route-level code splitting for fast initial load at scale
const Home = lazy(() => import("./pages/Home"));
const ProductList = lazy(() => import("./pages/ProductList"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderSuccess = lazy(() => import("./pages/OrderSuccess"));
const OrderTracking = lazy(() => import("./pages/OrderTracking"));
const Orders = lazy(() => import("./pages/Orders"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Account = lazy(() => import("./pages/Account"));
const SellerPortal = lazy(() => import("./pages/SellerPortal"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const NotFound = lazy(() => import("./pages/NotFound"));

function AppShell({ categories, categoryDetails }) {
  const { pathname } = useLocation();
  const isSellerWorkspace = pathname.startsWith("/seller");

  return (
    <div className="flex min-h-screen flex-col bg-bg-soft">
      {!isSellerWorkspace && <Navbar categories={categories} />}
      {!isSellerWorkspace && <CategoryBar categoryDetails={categoryDetails} />}
      <main className="flex-1">
        <Suspense fallback={<Loader />}>
          <Routes>
            <Route
              path="/"
              element={<Home categoryDetails={categoryDetails} />}
            />
            <Route path="/products" element={<ProductList />} />
            <Route path="/category/:name" element={<ProductList />} />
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
              path="/order/:id"
              element={
                <ProtectedRoute>
                  <OrderTracking />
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
              path="/wishlist"
              element={
                <ProtectedRoute>
                  <Wishlist />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <Account />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller"
              element={
                <ProtectedRoute roles={["seller", "admin"]}>
                  <SellerPortal />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {!isSellerWorkspace && <Footer />}
      {!isSellerWorkspace && <ChatWidget />}
      <Toaster position="bottom-left" toastOptions={{ duration: 2600 }} />
    </div>
  );
}

export default function App() {
  const hydrate = useAuth((s) => s.hydrate);
  const user = useAuth((s) => s.user);
  const loadWishlist = useWishlist((s) => s.load);
  const resetWishlist = useWishlist((s) => s.reset);
  const [categories, setCategories] = useState([]);
  const [categoryDetails, setCategoryDetails] = useState([]);

  useEffect(() => {
    hydrate();
    client
      .get("/products/categories")
      .then((r) => {
        setCategories(r.data.categories || []);
        setCategoryDetails(r.data.details || []);
      })
      .catch(() => {});
  }, [hydrate]);

  useEffect(() => {
    if (user) loadWishlist();
    else resetWishlist();
  }, [user, loadWishlist, resetWishlist]);

  return (
    <BrowserRouter>
      <AppShell categories={categories} categoryDetails={categoryDetails} />
    </BrowserRouter>
  );
}
