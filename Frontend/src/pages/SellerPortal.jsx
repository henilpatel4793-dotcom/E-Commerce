import { useEffect, useState, useCallback } from "react";
import {
  FaPlus,
  FaTrash,
  FaEdit,
  FaMagic,
  FaBoxOpen,
  FaCheck,
  FaTimes,
  FaShippingFast,
  FaTruck,
  FaClipboardList,
  FaRupeeSign,
  FaExclamationTriangle,
  FaComments,
  FaSearch,
  FaUndo,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import SellerLayout from "../components/SellerLayout";
import ProductImage from "../components/ProductImage";
import Loader from "../components/Loader";
import { useAuth } from "../store/authStore";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

const DEFAULT_CATEGORIES = [
  "Mobiles",
  "Laptops",
  "Tablets",
  "Audio",
  "Wearables",
  "Televisions",
  "Home Appliances",
  "Kitchen Appliances",
  "Fashion Apparel",
  "Footwear",
  "Books",
  "Gaming",
  "Computer Accessories",
  "Beauty & Personal Care",
  "Furniture",
  "Sports & Fitness",
];

const EMPTY_FORM = {
  title: "",
  category: "Mobiles",
  brand: "",
  price: "",
  mrp: "",
  stockQuantity: "25",
  description: "",
  tags: "",
  imageUrl: "",
};

const ACTIONS = {
  placed: [
    { to: "confirmed", label: "Accept Order", icon: <FaCheck />, cls: "bg-[#007600] hover:bg-green-800" },
    { to: "rejected", label: "Reject", icon: <FaTimes />, cls: "bg-red-600 hover:bg-red-700" },
  ],
  confirmed: [
    { to: "shipped", label: "Mark Shipped", icon: <FaShippingFast />, cls: "bg-brand hover:bg-subnav" },
  ],
  shipped: [
    { to: "out_for_delivery", label: "Out for Delivery", icon: <FaTruck />, cls: "bg-brand hover:bg-subnav" },
  ],
  out_for_delivery: [
    { to: "delivered", label: "Mark Delivered", icon: <FaCheck />, cls: "bg-[#007600] hover:bg-green-800" },
  ],
};

const orderStatusLabel = {
  placed: "Action Required — New",
  confirmed: "Confirmed",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export default function SellerPortal() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [tab, setTab] = useState("overview");

  // Server-paginated inventory state
  const [products, setProducts] = useState([]);
  const [prodPage, setProdPage] = useState(1);
  const [prodTotalPages, setProdTotalPages] = useState(1);
  const [prodTotal, setProdTotal] = useState(0);
  const [prodStats, setProdStats] = useState({ total: 0, inStock: 0, lowStock: 0, outOfStock: 0 });
  const [productSearch, setProductSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [allCategories, setAllCategories] = useState(DEFAULT_CATEGORIES);

  // Orders, returns, queries
  const [orders, setOrders] = useState([]);
  const [orderFilter, setOrderFilter] = useState("all");
  const [returnRequests, setReturnRequests] = useState([]);
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [returnActionId, setReturnActionId] = useState(null);

  // Add/Edit Product Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [genLoading, setGenLoading] = useState(false);

  const loadProducts = useCallback(() => {
    return client
      .get("/products/seller/mine", {
        params: {
          page: prodPage,
          limit: 20,
          q: productSearch.trim() || undefined,
          category: categoryFilter !== "all" ? categoryFilter : undefined,
          stock: stockFilter !== "all" ? stockFilter : undefined,
        },
      })
      .then(({ data }) => {
        setProducts(data.products || []);
        setProdTotal(data.total || 0);
        setProdTotalPages(data.totalPages || 1);
        if (data.stats) setProdStats(data.stats);
      });
  }, [prodPage, productSearch, categoryFilter, stockFilter]);

  const loadOrdersAndSupport = useCallback(() => {
    return Promise.all([
      client.get("/orders/seller/incoming"),
      client.get("/orders/admin/returns").catch(() => ({ data: { requests: [] } })),
      client.get("/queries").catch(() => ({ data: { queries: [] } })),
      client.get("/products/categories").catch(() => ({ data: { categories: [] } })),
    ]).then(([o, r, q, c]) => {
      setOrders(o.data.orders || []);
      setReturnRequests(r.data.requests || []);
      setQueries(q.data.queries || []);
      if (c.data.categories?.length) {
        setAllCategories([...new Set([...c.data.categories, ...DEFAULT_CATEGORIES])]);
      }
    });
  }, []);

  useEffect(() => {
    Promise.all([loadProducts(), loadOrdersAndSupport()]).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadProducts().catch(() => {});
  }, [loadProducts]);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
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
      setField("description", data.description);
      toast.success("Description generated!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenLoading(false);
    }
  };

  const submitProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category.trim(),
        brand: form.brand.trim(),
        price: Number(form.price),
        mrp: form.mrp ? Number(form.mrp) : undefined,
        stockQuantity: Number(form.stockQuantity || 0),
        description: form.description,
        tags: form.tags
          ? form.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        ...(form.imageUrl.trim() ? { images: [form.imageUrl.trim()] } : {}),
      };

      if (editingId) {
        await client.put(`/products/${editingId}`, payload);
        toast.success("Product updated!");
      } else {
        await client.post("/products", payload);
        toast.success("Product added to catalog!");
      }
      setModalOpen(false);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id) => {
    if (!confirm("Delete this product permanently?")) return;
    try {
      await client.delete(`/products/${id}`);
      toast.success("Product deleted");
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updateOrder = async (orderId, status) => {
    try {
      await client.patch(`/orders/${orderId}/status`, { status });
      toast.success(`Order marked ${status.replace(/_/g, " ")}`);
      loadOrdersAndSupport();
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const resolveReturn = async (orderId, status) => {
    setReturnActionId(orderId);
    try {
      await client.patch(`/orders/${orderId}/return-status`, { status });
      toast.success(`Return request ${status}`);
      loadOrdersAndSupport();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReturnActionId(null);
    }
  };

  const resolveQueryHandler = async (id) => {
    try {
      await client.patch(`/queries/${id}/resolve`);
      setQueries((prev) => prev.filter((q) => q._id !== id));
      toast.success("Support query resolved");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const pendingOrders = orders.filter((o) => o.status === "placed").length;
  const revenue = orders
    .filter((o) => o.status !== "rejected" && o.status !== "cancelled")
    .reduce((s, o) => s + o.totalAmount, 0);
  const pendingQueries = queries.filter((q) => q.status !== "closed").length;
  const pendingReturns = returnRequests.filter((r) => r.requestStatus === "requested").length;

  const visibleOrders = orders.filter((o) =>
    orderFilter === "all" ? true : o.status === orderFilter
  );

  const OrderCard = ({ o }) => (
    <div className="rounded-md border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <p className="text-sm font-bold text-slate-900">
            Order #{o._id.slice(-8).toUpperCase()}
          </p>
          <p className="text-xs text-slate-500">
            {o.userId?.name || "Customer"} ({o.userId?.email || "—"}) ·{" "}
            {new Date(o.createdAt).toLocaleString("en-IN", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
        <span
          className={`rounded px-2.5 py-0.5 text-xs font-bold ${
            o.status === "placed"
              ? "bg-amber-50 text-amber-700"
              : o.status === "delivered"
              ? "bg-green-50 text-[#007600]"
              : o.status === "rejected" || o.status === "cancelled"
              ? "bg-red-50 text-red-700"
              : "bg-blue-50 text-blue-700"
          }`}
        >
          {orderStatusLabel[o.status] || o.status}
        </span>
      </div>

      <div className="mt-3 space-y-2">
        {o.items.map((i, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <ProductImage
              src={i.image}
              alt={i.title}
              className="h-10 w-10 rounded border border-slate-100 object-cover"
            />
            <span className="flex-1 text-xs font-medium text-slate-800">
              {i.title} × {i.qty}
            </span>
            <span className="text-xs font-bold text-slate-900">{inr(i.price * i.qty)}</span>
          </div>
        ))}
      </div>

      <div className="mt-3 text-xs text-slate-600">
        Ship to: <strong>{o.shippingAddress?.fullName}</strong>, {o.shippingAddress?.line1},{" "}
        {o.shippingAddress?.city} — {o.shippingAddress?.pincode} · 📞 {o.shippingAddress?.phone}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <span className="text-sm font-bold text-slate-900">
          Total: {inr(o.totalAmount)} ({o.paymentMethod})
        </span>
        <div className="flex flex-wrap gap-2">
          {(ACTIONS[o.status] || []).map((a) => (
            <button
              key={a.to}
              type="button"
              onClick={() => updateOrder(o._id, a.to)}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold text-white ${a.cls}`}
            >
              {a.icon} {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">
                    {isAdmin ? "Marketplace Admin Console" : "Seller Central Overview"}
                  </h1>
                  <p className="text-xs text-slate-500">
                    Manage catalog inventory, fulfill customer orders, and handle returns.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAdd}
                  className="flex items-center gap-1.5 rounded-full bg-cta-yellow px-4 py-2 text-xs font-bold text-slate-900 hover:bg-cta-yellow-hover"
                >
                  <FaPlus size={10} /> Add a Product
                </button>
              </div>

              {/* KPI Grid */}
              <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  {
                    label: "Active Catalog SKUs",
                    value: prodStats.total.toLocaleString("en-IN"),
                    icon: <FaBoxOpen />,
                    cls: "bg-blue-50 text-blue-700",
                  },
                  {
                    label: "Total Orders",
                    value: orders.length.toLocaleString("en-IN"),
                    icon: <FaClipboardList />,
                    cls: "bg-indigo-50 text-indigo-700",
                  },
                  {
                    label: "Unshipped / New Orders",
                    value: pendingOrders,
                    icon: <FaExclamationTriangle />,
                    cls: "bg-amber-50 text-amber-700",
                  },
                  {
                    label: "Gross Sales",
                    value: inr(revenue),
                    icon: <FaRupeeSign />,
                    cls: "bg-green-50 text-[#007600]",
                  },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-md border border-slate-200 bg-white p-4 shadow-2xs"
                  >
                    <span className={`grid h-9 w-9 place-items-center rounded ${s.cls}`}>
                      {s.icon}
                    </span>
                    <p className="mt-3 text-2xl font-extrabold text-slate-900">{s.value}</p>
                    <p className="text-xs text-slate-500">{s.label}</p>
                  </div>
                ))}
              </div>

              {/* Inventory Health Alerts */}
              <div className="mt-4 space-y-2">
                {prodStats.outOfStock > 0 && (
                  <div className="flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                    <span className="flex items-center gap-2 font-semibold">
                      <FaExclamationTriangle /> {prodStats.outOfStock} product(s) are out of stock.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setStockFilter("out_of_stock");
                        setTab("products");
                      }}
                      className="font-bold underline"
                    >
                      Restock now
                    </button>
                  </div>
                )}
                {prodStats.lowStock > 0 && (
                  <div className="flex items-center justify-between rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                    <span className="flex items-center gap-2 font-semibold">
                      <FaExclamationTriangle /> {prodStats.lowStock} product(s) have low stock (&lt; 10 units).
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setStockFilter("low_stock");
                        setTab("products");
                      }}
                      className="font-bold underline"
                    >
                      Review low stock
                    </button>
                  </div>
                )}
              </div>

              {/* Recent Orders */}
              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">Recent Customer Orders</h2>
                  <button
                    type="button"
                    onClick={() => setTab("orders")}
                    className="text-xs font-semibold text-link hover:underline"
                  >
                    Manage all orders
                  </button>
                </div>
                {orders.length === 0 ? (
                  <div className="rounded-md border border-slate-200 bg-white py-12 text-center text-xs text-slate-500">
                    No customer orders placed yet. Place an order from the storefront to see it here!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.slice(0, 5).map((o) => (
                      <OrderCard key={o._id} o={o} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===== INVENTORY (SERVER-PAGINATED) ===== */}
          {tab === "products" && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">Manage Inventory</h1>
                  <p className="text-xs text-slate-500">
                    Showing {products.length} of {prodTotal.toLocaleString("en-IN")} matching SKUs
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAdd}
                  className="flex items-center gap-1.5 rounded-full bg-cta-yellow px-4 py-2 text-xs font-bold text-slate-900 hover:bg-cta-yellow-hover"
                >
                  <FaPlus size={10} /> Add a Product
                </button>
              </div>

              {/* Filter Bar */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-md border border-slate-200 bg-white p-3">
                <div className="flex min-w-56 flex-1 items-center rounded border border-slate-300 px-3 py-1.5">
                  <FaSearch className="text-slate-400" size={12} />
                  <input
                    value={productSearch}
                    onChange={(e) => {
                      setProductSearch(e.target.value);
                      setProdPage(1);
                    }}
                    placeholder="Search SKU title or brand..."
                    className="w-full px-2 text-xs outline-none"
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setProdPage(1);
                  }}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
                >
                  <option value="all">All Departments</option>
                  {allCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  value={stockFilter}
                  onChange={(e) => {
                    setStockFilter(e.target.value);
                    setProdPage(1);
                  }}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
                >
                  <option value="all">All Stock ({prodStats.total})</option>
                  <option value="in_stock">In Stock ({prodStats.inStock})</option>
                  <option value="low_stock">Low Stock &lt; 10 ({prodStats.lowStock})</option>
                  <option value="out_of_stock">Out of Stock ({prodStats.outOfStock})</option>
                </select>
              </div>

              {/* Inventory Table */}
              <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Price / M.R.P.</th>
                      <th className="px-4 py-3">Available Stock</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-3">
                            <ProductImage
                              src={p.images?.[0]}
                              alt={p.title}
                              category={p.category}
                              className="h-10 w-10 shrink-0 rounded border border-slate-100 object-cover"
                            />
                            <div className="min-w-0">
                              <p className="max-w-xs truncate font-semibold text-slate-900">
                                {p.title}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {p.brand || "Generic"} {p.sku ? `· SKU #${p.sku}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{p.category}</td>
                        <td className="px-4 py-2.5">
                          <span className="font-bold text-slate-900">{inr(p.price)}</span>
                          {p.mrp > p.price && (
                            <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                              {inr(p.mrp)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`rounded px-2 py-0.5 font-bold ${
                              p.stockQuantity <= 0
                                ? "bg-red-50 text-red-700"
                                : p.stockQuantity < 10
                                ? "bg-amber-50 text-amber-700"
                                : "bg-green-50 text-[#007600]"
                            }`}
                          >
                            {p.stockQuantity} units
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              className="rounded border border-slate-300 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <FaEdit className="inline" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(p._id)}
                              className="rounded border border-red-200 px-2.5 py-1 font-semibold text-red-600 hover:bg-red-50"
                            >
                              <FaTrash className="inline" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {products.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-slate-400">
                          No products match your filter criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {prodTotalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
                  <span>
                    Page {prodPage} of {prodTotalPages}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={prodPage <= 1}
                      onClick={() => setProdPage((p) => p - 1)}
                      className="flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
                    >
                      <FaChevronLeft size={10} /> Prev
                    </button>
                    <button
                      type="button"
                      disabled={prodPage >= prodTotalPages}
                      onClick={() => setProdPage((p) => p + 1)}
                      className="flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
                    >
                      Next <FaChevronRight size={10} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===== ORDERS ===== */}
          {tab === "orders" && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-slate-900">Manage Orders ({orders.length})</h1>
                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value)}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
                >
                  <option value="all">All Statuses</option>
                  <option value="placed">Action Required (Placed)</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="shipped">Shipped</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {visibleOrders.length === 0 ? (
                <div className="mt-6 rounded-md border border-slate-200 bg-white py-16 text-center text-xs text-slate-500">
                  No orders in this status.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {visibleOrders.map((o) => (
                    <OrderCard key={o._id} o={o} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ===== RETURNS & REFUNDS ===== */}
          {tab === "returns" && (
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Returns &amp; Cancellations ({returnRequests.length})
              </h1>
              {returnRequests.length === 0 ? (
                <div className="mt-6 rounded-md border border-slate-200 bg-white py-16 text-center text-xs text-slate-500">
                  <FaUndo className="mx-auto mb-2 text-2xl text-slate-300" />
                  No return or cancellation requests yet.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {returnRequests.map((r) => (
                    <div
                      key={r._id}
                      className="rounded-md border border-slate-200 bg-white p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            Order #{String(r.orderId).slice(-8).toUpperCase()} · {r.customerName}
                          </p>
                          <p className="text-slate-500">{r.productDetails}</p>
                        </div>
                        <span className="rounded bg-amber-50 px-2.5 py-1 font-bold uppercase text-amber-800">
                          {r.requestStatus}
                        </span>
                      </div>
                      {r.reason && (
                        <p className="mt-2 text-slate-600">Reason: {r.reason}</p>
                      )}
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                        <span className="font-bold text-slate-900">{inr(r.totalAmount)}</span>
                        <div className="flex gap-2">
                          {r.requestStatus === "requested" && (
                            <>
                              <button
                                type="button"
                                disabled={returnActionId === r.orderId}
                                onClick={() => resolveReturn(r.orderId, "approved")}
                                className="rounded bg-[#007600] px-3 py-1 font-bold text-white hover:bg-green-800"
                              >
                                Approve Return
                              </button>
                              <button
                                type="button"
                                disabled={returnActionId === r.orderId}
                                onClick={() => resolveReturn(r.orderId, "rejected")}
                                className="rounded bg-red-600 px-3 py-1 font-bold text-white hover:bg-red-700"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {r.requestStatus === "approved" && (
                            <button
                              type="button"
                              disabled={returnActionId === r.orderId}
                              onClick={() => resolveReturn(r.orderId, "refunded")}
                              className="rounded bg-brand px-3 py-1 font-bold text-white hover:bg-subnav"
                            >
                              Issue Refund
                            </button>
                          )}
                        </div>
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
              <h1 className="text-2xl font-bold text-slate-900">
                Customer Support Inbox ({queries.length})
              </h1>
              <p className="text-xs text-slate-500">
                Questions submitted by shoppers via ShopZone Assistant.
              </p>
              {queries.length === 0 ? (
                <div className="mt-6 rounded-md border border-slate-200 bg-white py-16 text-center text-xs text-slate-500">
                  <FaComments className="mx-auto mb-2 text-2xl text-slate-300" />
                  No customer support queries pending.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {queries.map((q) => (
                    <div
                      key={q._id}
                      className="rounded-md border border-slate-200 bg-white p-4 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          {q.customerName} ({q.customerEmail})
                        </span>
                        <button
                          type="button"
                          onClick={() => resolveQueryHandler(q._id)}
                          className="rounded border border-slate-300 px-2.5 py-1 font-semibold hover:bg-slate-50"
                        >
                          Mark Resolved
                        </button>
                      </div>
                      <p className="mt-2 font-medium text-slate-800">Q: {q.question}</p>
                      <p className="mt-1 text-slate-600">A: {q.answer}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? "Edit Product Listing" : "Add New Product Listing"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-500 hover:text-slate-800"
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={submitProduct} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Product Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setField("title", e.target.value)}
                  placeholder="e.g. Sony WH-1000XM5 Wireless Headphones"
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Department *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setField("category", e.target.value)}
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  >
                    {allCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700">Brand</label>
                  <input
                    value={form.brand}
                    onChange={(e) => setField("brand", e.target.value)}
                    placeholder="e.g. Sony"
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Selling Price (₹) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.price}
                    onChange={(e) => setField("price", e.target.value)}
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">M.R.P. (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.mrp}
                    onChange={(e) => setField("mrp", e.target.value)}
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Stock Units *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stockQuantity}
                    onChange={(e) => setField("stockQuantity", e.target.value)}
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700">Description</label>
                  <button
                    type="button"
                    disabled={genLoading}
                    onClick={generateDescription}
                    className="flex items-center gap-1 font-bold text-link hover:underline"
                  >
                    <FaMagic size={10} /> {genLoading ? "Generating..." : "Auto-Generate"}
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                  placeholder="Key features, specs and warranty..."
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Search Tags (comma-separated)</label>
                  <input
                    value={form.tags}
                    onChange={(e) => setField("tags", e.target.value)}
                    placeholder="wireless, bluetooth, anc"
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Image URL (optional)</label>
                  <input
                    value={form.imageUrl}
                    onChange={(e) => setField("imageUrl", e.target.value)}
                    placeholder="Auto-assigned if blank"
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-slate-300 px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-cta-yellow px-5 py-2 font-bold text-slate-900 hover:bg-cta-yellow-hover disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Publish Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </SellerLayout>
  );
}
