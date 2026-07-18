import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaPlus,
  FaTrash,
  FaEdit,
  FaMagic,
  FaBoxOpen,
  FaSpinner,
  FaCheck,
  FaTimes,
  FaShippingFast,
  FaTruck,
  FaClipboardList,
  FaRupeeSign,
  FaExclamationTriangle,
  FaComments,
  FaStar,
  FaRegStar,
  FaEnvelope,
  FaIdBadge,
  FaSearch,
  FaUndo,
  FaBolt,
  FaPlayCircle,
  FaStopCircle,
  FaBoxes,
} from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import SellerLayout from "../components/SellerLayout";
import Loader from "../components/Loader";
import { useAuth } from "../store/authStore";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const categories = ["Electronics", "Fashion", "Home", "Beauty", "Sports", "Books"];
const empty = {
  title: "",
  category: "Electronics",
  brand: "",
  price: "",
  mrp: "",
  stockQuantity: "",
  description: "",
  tags: "",
  imageUrl: "",
};

const ACTIONS = {
  placed: [
    { to: "confirmed", label: "Accept", icon: <FaCheck />, cls: "bg-green-500 hover:bg-green-600" },
    { to: "rejected", label: "Reject", icon: <FaTimes />, cls: "bg-red-500 hover:bg-red-600" },
  ],
  confirmed: [{ to: "shipped", label: "Dispatch", icon: <FaShippingFast />, cls: "bg-brand hover:bg-brand-dark" }],
  shipped: [{ to: "out_for_delivery", label: "Out for Delivery", icon: <FaTruck />, cls: "bg-brand hover:bg-brand-dark" }],
  out_for_delivery: [{ to: "delivered", label: "Mark Delivered", icon: <FaCheck />, cls: "bg-green-500 hover:bg-green-600" }],
};
const orderStatusLabel = {
  placed: "New — needs action",
  confirmed: "Confirmed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const categoryLabel = {
  product_suggestion: "Product Suggestion",
  price_inquiry: "Price Inquiry",
  cart_action: "Cart / Order Action",
  order_status: "Order Status",
  return_refund: "Return & Refund",
  general: "General",
};

const urgencyStyle = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-amber-50 text-amber-600",
  high: "bg-red-50 text-red-600",
};

export default function SellerPortal() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [tab, setTab] = useState("overview");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [queries, setQueries] = useState([]);
  const [returnRequests, setReturnRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Products tab — search + stock filter
  const [productSearch, setProductSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all"); // all | in_stock | out_of_stock

  // Automatic Orders simulation
  const [autoSim, setAutoSim] = useState(false);
  const [simTicks, setSimTicks] = useState(0);
  const [returnActionId, setReturnActionId] = useState(null);

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [genLoading, setGenLoading] = useState(false);

  const loadAll = () =>
    Promise.all([
      client.get("/products/seller/mine"),
      client.get("/orders/seller/incoming"),
      client.get("/queries").catch(() => ({ data: { queries: [] } })),
      client.get("/orders/admin/returns").catch(() => ({ data: { requests: [] } })),
    ])
      .then(([p, o, q, r]) => {
        setProducts(p.data.products);
        setOrders(o.data.orders);
        setQueries(q.data.queries || []);
        setReturnRequests(r.data.requests || []);
      })
      .finally(() => setLoading(false));

  useEffect(() => {
    loadAll();
  }, []);

  // While "Automatic Orders" is enabled, trigger one simulated order/query
  // every few seconds and refresh the dashboard so everything (Products,
  // Orders, Customer Queries, Return & Refund Requests) updates live.
  useEffect(() => {
    if (!autoSim) return;
    const id = setInterval(() => {
      client
        .post("/simulation/step")
        .then(() => {
          setSimTicks((n) => n + 1);
          loadAll();
        })
        .catch(() => {
          /* best-effort — a failed tick shouldn't stop the simulation */
        });
    }, 4000);
    return () => clearInterval(id);
  }, [autoSim]);

  const resolveReturn = async (orderId, status) => {
    setReturnActionId(orderId);
    try {
      await client.patch(`/orders/${orderId}/return-status`, { status });
      toast.success(`Return request ${status}`);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReturnActionId(null);
    }
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const openAdd = () => {
    setEditingId(null);
    setForm(empty);
    setModalOpen(true);
  };
  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      title: p.title,
      category: p.category,
      brand: p.brand || "",
      price: p.price,
      mrp: p.mrp || "",
      stockQuantity: p.stockQuantity,
      description: p.description || "",
      tags: (p.tags || []).join(", "),
      imageUrl: p.images?.[0] || "",
    });
    setModalOpen(true);
  };

  const generateDescription = async () => {
    if (!form.title) return toast.error("Enter a product title first");
    setGenLoading(true);
    try {
      const { data } = await client.post("/ai/describe", {
        title: form.title,
        category: form.category,
        brand: form.brand,
        keywords: form.tags,
      });
      set("description", data.description);
      toast.success("AI description generated!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenLoading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const kw = form.title.trim().split(/\s+/).slice(0, 2).join(",") || "product";
      const images = form.imageUrl
        ? [form.imageUrl]
        : [`https://loremflickr.com/600/600/${encodeURIComponent(kw)}?lock=1`];
      const payload = {
        title: form.title,
        category: form.category,
        brand: form.brand,
        price: Number(form.price),
        mrp: form.mrp ? Number(form.mrp) : undefined,
        stockQuantity: Number(form.stockQuantity || 0),
        description: form.description,
        tags: form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        images,
      };
      if (editingId) {
        await client.put(`/products/${editingId}`, payload);
        toast.success("Product updated!");
      } else {
        await client.post("/products", payload);
        toast.success("Product added!");
      }
      setModalOpen(false);
      setForm(empty);
      setEditingId(null);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this product?")) return;
    try {
      await client.delete(`/products/${id}`);
      setProducts((p) => p.filter((x) => x._id !== id));
      toast.success("Deleted");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updateOrder = async (orderId, status) => {
    try {
      await client.patch(`/orders/${orderId}/status`, { status });
      const o = await client.get("/orders/seller/incoming");
      setOrders(o.data.orders);
      toast.success(`Order ${status}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const resolveQueryHandler = async (id) => {
    try {
      await client.patch(`/queries/${id}/resolve`);
      setQueries((prev) => prev.filter((q) => q._id !== id));
      toast.success("Query marked as done");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const pendingOrders = orders.filter((o) => o.status === "placed").length;
  const pendingOrdersList = orders.filter((o) => o.status === "placed");
  const revenue = orders
    .filter((o) => o.status !== "rejected" && o.status !== "cancelled")
    .reduce((s, o) => s + o.totalAmount, 0);
  const outOfStock = products.filter((p) => p.stockQuantity <= 0).length;
  const pendingQueries = queries.filter((q) => q.status !== "closed").length;
  const pendingReturns = returnRequests.filter((r) => r.requestStatus === "requested").length;

  const OrderCard = ({ o }) => (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <p className="text-sm font-semibold text-slate-800">
            Order #{o._id.slice(-8).toUpperCase()}
          </p>
          <p className="text-xs text-slate-400">
            {o.userId?.name} · {new Date(o.createdAt).toLocaleDateString("en-IN")}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            o.status === "placed"
              ? "bg-amber-50 text-amber-600"
              : o.status === "delivered"
              ? "bg-green-50 text-green-600"
              : o.status === "rejected"
              ? "bg-red-50 text-red-600"
              : "bg-brand/10 text-brand"
          }`}
        >
          {orderStatusLabel[o.status] || o.status}
        </span>
      </div>
      <div className="mt-3 space-y-2">
        {o.items.map((i) => (
          <div key={i.productId} className="flex items-center gap-3">
            <img src={i.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
            <span className="flex-1 text-sm text-slate-600">
              {i.title} × {i.qty}
            </span>
            <span className="text-sm font-medium">{inr(i.price * i.qty)}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 text-xs text-slate-500">
        📍 {o.shippingAddress?.line1}, {o.shippingAddress?.city} — {o.shippingAddress?.pincode} · 📞{" "}
        {o.shippingAddress?.phone}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="font-bold text-slate-900">{inr(o.totalAmount)} (COD)</span>
        <div className="flex gap-2">
          {(ACTIONS[o.status] || []).map((a) => (
            <button
              key={a.to}
              onClick={() => updateOrder(o._id, a.to)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white ${a.cls}`}
            >
              {a.icon} {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.title.toLowerCase().includes(productSearch.trim().toLowerCase());
    const matchesStock =
      stockFilter === "all" ||
      (stockFilter === "in_stock" && p.stockQuantity > 0) ||
      (stockFilter === "out_of_stock" && p.stockQuantity <= 0);
    return matchesSearch && matchesStock;
  });

  return (
    <SellerLayout
      active={tab}
      onNav={setTab}
      pendingOrders={pendingOrders}
      pendingQueries={pendingQueries}
      pendingReturns={pendingReturns}
    >
      {loading ? (
        <Loader />
      ) : (
        <>
          {/* ===== OVERVIEW ===== */}
          {tab === "overview" && (
            <div>
              <h1 className="font-display text-3xl font-medium text-brand">
                {isAdmin ? "Admin Dashboard" : "Seller Dashboard"}
              </h1>
              <p className="text-sm text-slate-400">
                {isAdmin ? "Platform-wide overview across every seller." : "Your store at a glance."}
              </p>

              {/* Automatic Orders simulation toggle */}
              <div
                className={`mt-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-brand/10 p-4 shadow-sm ${
                  autoSim ? "bg-brand text-cream" : "bg-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-lg ${
                      autoSim ? "bg-white/20" : "bg-peach text-brand"
                    }`}
                  >
                    <FaBolt />
                  </span>
                  <div>
                    <p className={`font-semibold ${autoSim ? "text-white" : "text-slate-800"}`}>
                      Automatic Orders {autoSim && <span className="ml-1 animate-pulse">● LIVE</span>}
                    </p>
                    <p className={`text-xs ${autoSim ? "text-white/80" : "text-slate-400"}`}>
                      {autoSim
                        ? `Simulating customer orders & queries every few seconds · ${simTicks} tick${
                            simTicks === 1 ? "" : "s"
                          } so far`
                        : "Continuously generate simulated customer orders, queries & AI replies to preview the live dashboard."}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setAutoSim((v) => !v)}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
                    autoSim ? "bg-white text-brand hover:bg-white/90" : "bg-brand text-cream hover:bg-brand-dark"
                  }`}
                >
                  {autoSim ? (
                    <>
                      <FaStopCircle /> Stop Simulation
                    </>
                  ) : (
                    <>
                      <FaPlayCircle /> Start Simulation
                    </>
                  )}
                </button>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  {
                    label: isAdmin ? "All Products" : "Products",
                    value: products.length,
                    icon: <FaBoxOpen />,
                    cls: "text-brand bg-brand/10",
                  },
                  {
                    label: isAdmin ? "All Orders" : "Total Orders",
                    value: orders.length,
                    icon: <FaClipboardList />,
                    cls: "text-brand bg-brand/10",
                  },
                  { label: "Pending Orders", value: pendingOrders, icon: <FaExclamationTriangle />, cls: "text-amber-600 bg-amber-50" },
                  { label: "Revenue", value: inr(revenue), icon: <FaRupeeSign />, cls: "text-green-600 bg-green-50" },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl border border-brand/10 bg-white p-4 shadow-sm">
                    <span className={`grid h-10 w-10 place-items-center rounded-lg ${s.cls}`}>{s.icon}</span>
                    <p className="mt-3 text-2xl font-extrabold text-slate-800">{s.value}</p>
                    <p className="text-xs text-slate-400">{s.label}</p>
                  </div>
                ))}
              </div>

              {pendingQueries > 0 && (
                <div className="mt-4 flex items-center gap-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-700">
                  <FaComments /> {pendingQueries} customer quer{pendingQueries > 1 ? "ies" : "y"} awaiting feedback — see the Customer Queries tab.
                </div>
              )}

              {outOfStock > 0 && (
                <div className="mt-4 flex items-center gap-2 rounded-2xl bg-red-50 p-4 text-sm text-red-600">
                  <FaExclamationTriangle /> {outOfStock} product(s) are out of stock — restock them in the Products tab.
                </div>
              )}

              {/* Recent orders preview */}
              <h2 className="mt-8 mb-3 font-display text-2xl font-medium text-brand">Recent Orders</h2>
              {orders.length === 0 ? (
                <p className="rounded-2xl border border-brand/10 bg-white p-6 text-center text-sm text-brand/60 shadow-sm">No orders yet.</p>
              ) : (
                <div className="space-y-2">
                  {orders.slice(0, 5).map((o) => (
                    <button
                      key={o._id}
                      onClick={() => setTab("orders")}
                      className="flex w-full items-center justify-between rounded-2xl border border-brand/10 bg-white p-3 text-left shadow-sm hover:shadow-md"
                    >
                      <span className="text-sm font-medium text-slate-700">
                        #{o._id.slice(-8).toUpperCase()} · {o.userId?.name || "Customer"}
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-sm font-bold text-slate-800">{inr(o.totalAmount)}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                          {orderStatusLabel[o.status]}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ===== PRODUCTS ===== */}
          {tab === "products" && (
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl font-bold text-slate-800">Products</h1>
                  <p className="text-sm text-slate-400">
                    {filteredProducts.length} of {products.length} shown
                  </p>
                </div>
                <button
                  onClick={openAdd}
                  className="flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-cream hover:bg-brand-dark"
                >
                  <FaPlus /> Add Product
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <FaSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products by name…"
                    className="w-full rounded-full border border-brand/15 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand"
                  />
                </div>
                <div className="flex gap-2">
                  {[
                    { key: "all", label: "All", icon: <FaBoxes /> },
                    { key: "in_stock", label: "In Stock", icon: <FaCheck /> },
                    { key: "out_of_stock", label: "Out of Stock", icon: <FaExclamationTriangle /> },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setStockFilter(f.key)}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                        stockFilter === f.key
                          ? "bg-brand text-cream"
                          : "bg-white text-slate-600 hover:bg-brand/5"
                      }`}
                    >
                      {f.icon} {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {products.length === 0 ? (
                <div className="mt-6 rounded-xl bg-white p-10 text-center text-slate-400 shadow-sm">
                  <FaBoxOpen className="mx-auto text-4xl" />
                  <p className="mt-2 text-sm">No products yet. Add your first one!</p>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="mt-6 rounded-xl bg-white p-10 text-center text-slate-400 shadow-sm">
                  <FaSearch className="mx-auto text-4xl" />
                  <p className="mt-2 text-sm">No products match your search/filter.</p>
                </div>
              ) : (
                <div className="mt-5 overflow-hidden rounded-2xl bg-white shadow-sm">
                  {filteredProducts.map((p) => (
                    <div
                      key={p._id}
                      className="flex items-center gap-4 border-b border-brand/10 p-3 last:border-0"
                    >
                      <img src={p.images?.[0]} alt="" className="h-14 w-14 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-800">{p.title}</p>
                        <p className="text-sm text-slate-500">
                          {inr(p.price)} · {p.category}
                          {" · "}
                          <span className={p.stockQuantity <= 0 ? "text-red-500" : "text-green-600"}>
                            {p.stockQuantity <= 0 ? "Out of stock" : `${p.stockQuantity} in stock`}
                          </span>
                        </p>
                      </div>
                      <button
                        onClick={() => openEdit(p)}
                        className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                        title="Edit"
                      >
                        <FaEdit />
                      </button>
                      <button
                        onClick={() => remove(p._id)}
                        className="grid h-9 w-9 place-items-center rounded-lg text-red-500 hover:bg-red-50"
                        title="Delete"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ===== ORDERS ===== */}
          {tab === "orders" && (
            <div>
              <h1 className="text-xl font-bold text-slate-800">Orders</h1>
              <p className="text-sm text-slate-400">{orders.length} total · {pendingOrders} need action</p>

              {/* ===== PENDING ORDERS — awaiting accept/reject ===== */}
              <div className="mt-5">
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-amber-600">
                  <FaExclamationTriangle /> Pending Orders ({pendingOrdersList.length})
                </h2>
                {pendingOrdersList.length === 0 ? (
                  <div className="mt-2 rounded-xl bg-white p-6 text-center text-sm text-slate-400 shadow-sm">
                    No pending orders — everything's been accepted or rejected.
                  </div>
                ) : (
                  <div className="mt-2 space-y-4 rounded-xl border-2 border-amber-100 bg-amber-50/40 p-3">
                    {pendingOrdersList.map((o) => (
                      <OrderCard key={o._id} o={o} />
                    ))}
                  </div>
                )}
              </div>

              {/* ===== ALL ORDERS ===== */}
              <h2 className="mt-8 text-sm font-bold uppercase tracking-wide text-slate-500">All Orders</h2>
              {orders.length === 0 ? (
                <div className="mt-2 rounded-xl bg-white p-10 text-center text-slate-400 shadow-sm">
                  <FaClipboardList className="mx-auto text-4xl" />
                  <p className="mt-2 text-sm">No orders yet.</p>
                </div>
              ) : (
                <div className="mt-2 space-y-4">
                  {orders.map((o) => (
                    <OrderCard key={o._id} o={o} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ===== RETURN & REFUND REQUESTS ===== */}
          {tab === "returns" && (
            <div>
              <h1 className="text-xl font-bold text-slate-800">Return & Refund Requests</h1>
              <p className="text-sm text-slate-400">
                {returnRequests.length} request{returnRequests.length !== 1 ? "s" : ""} · {pendingReturns} awaiting review
              </p>

              {returnRequests.length === 0 ? (
                <div className="mt-6 rounded-xl bg-white p-10 text-center text-slate-400 shadow-sm">
                  <FaUndo className="mx-auto text-4xl" />
                  <p className="mt-2 text-sm">
                    No cancellations or return/refund requests yet. They'll show up here automatically —
                    whether a customer cancels/returns manually from My Orders, or via the AI assistant.
                  </p>
                </div>
              ) : (
                <div className="mt-5 overflow-hidden rounded-2xl bg-white shadow-sm">
                  <div className="grid grid-cols-12 gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <span className="col-span-2">Customer</span>
                    <span className="col-span-2">Order ID</span>
                    <span className="col-span-3">Product Details</span>
                    <span className="col-span-1">Amount</span>
                    <span className="col-span-2">Status</span>
                    <span className="col-span-2">Action</span>
                  </div>
                  {returnRequests.map((r) => (
                    <div
                      key={r._id}
                      className="grid grid-cols-12 items-center gap-2 border-b border-slate-50 px-4 py-3 text-sm last:border-0"
                    >
                      <div className="col-span-2 min-w-0">
                        <p className="flex items-center gap-1 truncate font-semibold text-slate-700">
                          <FaIdBadge className="shrink-0 text-brand" size={11} /> {r.customerId}
                        </p>
                        <p className="flex items-center gap-1 truncate text-xs text-slate-400">
                          <FaEnvelope className="shrink-0" size={10} /> {r.customerEmail}
                        </p>
                      </div>
                      <span className="col-span-2 truncate text-xs font-medium text-slate-600">
                        #{r.orderId.toString().slice(-8).toUpperCase()}
                      </span>
                      <span className="col-span-3 truncate text-xs text-slate-600" title={r.productDetails}>
                        {r.productDetails}
                      </span>
                      <span className="col-span-1 text-xs font-semibold text-slate-800">{inr(r.totalAmount)}</span>
                      <div className="col-span-2">
                        <span
                          className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                            r.requestStatus === "requested"
                              ? "bg-amber-50 text-amber-600"
                              : r.requestStatus === "approved"
                              ? "bg-brand/10 text-brand"
                              : r.requestStatus === "refunded"
                              ? "bg-green-50 text-green-600"
                              : r.requestStatus === "rejected"
                              ? "bg-red-50 text-red-600"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {r.requestStatus} {r.type === "cancellation" ? "(cancel)" : "(return)"}
                        </span>
                      </div>
                      <div className="col-span-2 flex gap-1.5">
                        {r.type === "return_refund" && r.requestStatus === "requested" && (
                          <>
                            <button
                              disabled={returnActionId === r.orderId}
                              onClick={() => resolveReturn(r.orderId, "approved")}
                              className="rounded-md bg-green-500 px-2 py-1 text-[11px] font-semibold text-white hover:bg-green-600 disabled:opacity-60"
                            >
                              Approve
                            </button>
                            <button
                              disabled={returnActionId === r.orderId}
                              onClick={() => resolveReturn(r.orderId, "rejected")}
                              className="rounded-md bg-red-500 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-600 disabled:opacity-60"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {r.type === "return_refund" && r.requestStatus === "approved" && (
                          <button
                            disabled={returnActionId === r.orderId}
                            onClick={() => resolveReturn(r.orderId, "refunded")}
                            className="rounded-md bg-brand px-2 py-1 text-[11px] font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                          >
                            Mark Refunded
                          </button>
                        )}
                        {(r.type === "cancellation" ||
                          ["rejected", "refunded"].includes(r.requestStatus)) && (
                          <span className="text-[11px] text-slate-400">No action needed</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ===== CUSTOMER QUERIES ===== */}
          {tab === "queries" && (
            <div>
              <h1 className="text-xl font-bold text-slate-800">Customer Queries</h1>
              <p className="text-sm text-slate-400">
                {queries.length} question{queries.length !== 1 ? "s" : ""} asked to SN Assistant · {pendingQueries} awaiting feedback
              </p>

              {queries.length === 0 ? (
                <div className="mt-6 rounded-xl bg-white p-10 text-center text-slate-400 shadow-sm">
                  <FaComments className="mx-auto text-4xl" />
                  <p className="mt-2 text-sm">No customer queries yet. They'll show up here as customers chat with SN Assistant.</p>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {queries.map((q) => (
                    <div key={q._id} className="rounded-xl bg-white p-5 shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="flex items-center gap-1 font-semibold text-slate-700">
                            <FaIdBadge className="text-brand" /> {q.customerId}
                          </span>
                          <span className="flex items-center gap-1">
                            <FaEnvelope className="text-slate-400" /> {q.customerEmail}
                          </span>
                          <span className="text-slate-400">{new Date(q.createdAt).toLocaleString("en-IN")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                            {categoryLabel[q.category] || q.category}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                              urgencyStyle[q.urgency] || urgencyStyle.low
                            }`}
                          >
                            {q.urgency} urgency
                          </span>
                          {typeof q.priority === "number" && (
                            <span
                              className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white"
                              title="Priority score — higher-value products and return/refund/cancellation requests rank higher"
                            >
                              Priority {q.priority}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 space-y-2">
                        <p className="text-sm text-slate-800">
                          <span className="font-semibold text-slate-500">Q: </span>
                          {q.question}
                        </p>
                        <p className="whitespace-pre-wrap text-sm text-slate-600">
                          <span className="font-semibold text-slate-500">AI: </span>
                          {q.answer}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                        {q.feedback?.rating ? (
                          <div className="flex items-center gap-2">
                            <div className="flex text-amber-400">
                              {[1, 2, 3, 4, 5].map((n) =>
                                n <= q.feedback.rating ? (
                                  <FaStar key={n} size={13} />
                                ) : (
                                  <FaRegStar key={n} size={13} />
                                )
                              )}
                            </div>
                            {q.feedback.comment && (
                              <span className="text-xs italic text-slate-500">"{q.feedback.comment}"</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">No feedback yet</span>
                        )}
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              q.status === "closed" ? "bg-green-50 text-green-600" : "bg-amber-50 text-amber-600"
                            }`}
                          >
                            {q.status === "closed" ? "Feedback received" : "Awaiting feedback"}
                          </span>
                          <button
                            onClick={() => resolveQueryHandler(q._id)}
                            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-green-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-600"
                          >
                            <FaCheck /> Mark as Done
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Add/Edit product modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={submit}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            >
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
                {editingId ? <FaEdit className="text-brand" /> : <FaPlus className="text-brand" />}
                {editingId ? "Edit Product" : "Add New Product"}
              </h2>

              <div className="space-y-3">
                <input
                  required
                  placeholder="Product title"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={form.category}
                    onChange={(e) => set("category", e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    placeholder="Brand"
                    value={form.brand}
                    onChange={(e) => set("brand", e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <input
                    required
                    type="number"
                    placeholder="Price ₹"
                    value={form.price}
                    onChange={(e) => set("price", e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
                  />
                  <input
                    type="number"
                    placeholder="MRP ₹"
                    value={form.mrp}
                    onChange={(e) => set("mrp", e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
                  />
                  <input
                    type="number"
                    placeholder="Stock"
                    value={form.stockQuantity}
                    onChange={(e) => set("stockQuantity", e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
                  />
                </div>
                <input
                  placeholder="Image URL (optional)"
                  value={form.imageUrl}
                  onChange={(e) => set("imageUrl", e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
                />
                <input
                  placeholder="Tags (comma separated)"
                  value={form.tags}
                  onChange={(e) => set("tags", e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
                />
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-600">Description</label>
                    <button
                      type="button"
                      onClick={generateDescription}
                      disabled={genLoading}
                      className="flex items-center gap-1 rounded-md bg-brand/10 px-2 py-1 text-xs font-semibold text-brand hover:bg-brand/20 disabled:opacity-60"
                    >
                      {genLoading ? <FaSpinner className="animate-spin" /> : <FaMagic />}
                      {genLoading ? "Generating..." : "AI Generate"}
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    placeholder="Describe your product, or let AI write it..."
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  disabled={saving}
                  className="flex-1 rounded-lg bg-brand py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingId ? "Update Product" : "Add Product"}
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </SellerLayout>
  );
}
