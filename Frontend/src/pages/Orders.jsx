import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaBoxOpen, FaSearch, FaRedoAlt, FaTimesCircle, FaUndo } from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { useCart } from "../store/cartStore";
import ProductImage from "../components/ProductImage";
import Loader from "../components/Loader";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

const statusInfo = {
  placed: { label: "Order Placed", cls: "text-amber-700 bg-amber-50" },
  confirmed: { label: "Order Confirmed", cls: "text-blue-700 bg-blue-50" },
  shipped: { label: "Shipped", cls: "text-indigo-700 bg-indigo-50" },
  out_for_delivery: { label: "Out for Delivery", cls: "text-indigo-700 bg-indigo-50" },
  delivered: { label: "Delivered", cls: "text-[#007600] bg-green-50" },
  rejected: { label: "Rejected by Seller", cls: "text-red-700 bg-red-50" },
  cancelled: { label: "Cancelled", cls: "text-red-700 bg-red-50" },
};

const CANCELLABLE = ["placed", "confirmed"];

const returnStatusLabel = {
  requested: { label: "Return Requested", cls: "text-amber-700 bg-amber-50" },
  approved: { label: "Return Approved", cls: "text-blue-700 bg-blue-50" },
  rejected: { label: "Return Rejected", cls: "text-red-700 bg-red-50" },
  refunded: { label: "Refund Processed", cls: "text-[#007600] bg-green-50" },
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [tab, setTab] = useState("all"); // all | open | cancelled
  const [search, setSearch] = useState("");
  const addToCart = useCart((s) => s.addToCart);

  const load = () =>
    client
      .get("/orders/mine")
      .then((r) => setOrders(r.data.orders || []))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const cancelOrder = async (id) => {
    if (!confirm("Cancel this order? Stock will be released immediately.")) return;
    setBusyId(id);
    try {
      await client.patch(`/orders/${id}/cancel`, { reason: "Cancelled by customer from Your Orders" });
      toast.success("Order cancelled");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const returnOrder = async (id) => {
    if (!confirm("Request a 7-day return & refund for this delivered order?")) return;
    setBusyId(id);
    try {
      await client.patch(`/orders/${id}/return`, { reason: "Return requested by customer" });
      toast.success("Return request submitted");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const buyAgain = (item) => {
    addToCart(
      {
        _id: item.productId,
        title: item.title,
        brand: item.brand || "",
        price: item.price,
        images: [item.image],
        stockQuantity: 99,
      },
      1
    );
    toast.success("Added to Cart");
  };

  if (loading) return <Loader />;

  const filtered = orders.filter((o) => {
    if (tab === "open" && ["delivered", "cancelled", "rejected"].includes(o.status)) return false;
    if (tab === "cancelled" && !["cancelled", "rejected"].includes(o.status)) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const matchId = o._id.toLowerCase().includes(q);
      const matchItem = o.items?.some((i) => i.title?.toLowerCase().includes(q));
      return matchId || matchItem;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-5xl px-3 py-6 sm:px-4">
      {/* Header + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <nav className="text-xs text-slate-500">
            <Link to="/account" className="hover:underline">Your Account</Link> ›{" "}
            <span className="text-accent font-semibold">Your Orders</span>
          </nav>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Your Orders</h1>
        </div>

        <div className="flex items-center overflow-hidden rounded-md border border-slate-300 bg-white">
          <span className="pl-3 text-slate-400">
            <FaSearch size={12} />
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all orders"
            className="w-56 px-2.5 py-1.5 text-xs outline-none sm:w-64"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-4 flex gap-6 border-b border-slate-300 text-xs font-semibold sm:text-sm">
        {[
          { k: "all", l: `Orders (${orders.length})` },
          { k: "open", l: "Not Yet Shipped / Open" },
          { k: "cancelled", l: "Cancelled Orders" },
        ].map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => setTab(t.k)}
            className={`border-b-2 pb-2.5 transition ${
              tab === t.k
                ? "border-accent font-bold text-slate-900"
                : "border-transparent text-link hover:text-slate-800"
            }`}
          >
            {t.l}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-md border border-slate-200 bg-white py-16 text-center">
          <FaBoxOpen className="mx-auto text-4xl text-slate-300" />
          <p className="mt-3 text-base font-bold text-slate-800">No orders found</p>
          <Link
            to="/products"
            className="mt-4 inline-block rounded-full bg-cta-yellow px-6 py-2 text-xs font-bold text-slate-900 hover:bg-cta-yellow-hover"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {filtered.map((o) => {
            const s = statusInfo[o.status] || { label: o.status, cls: "bg-slate-100 text-slate-700" };
            return (
              <div
                key={o._id}
                className="overflow-hidden rounded-md border border-slate-300 bg-white"
              >
                {/* Amazon Gray Order Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-100 px-4 py-3 text-xs text-slate-600">
                  <div className="flex flex-wrap gap-6">
                    <div>
                      <p className="text-[10px] font-bold uppercase">Order Placed</p>
                      <p className="font-medium text-slate-800">
                        {new Date(o.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase">Total</p>
                      <p className="font-bold text-slate-900">{inr(o.totalAmount)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase">Ship To</p>
                      <p className="font-medium text-link">
                        {o.shippingAddress?.fullName || o.shippingAddress?.city || "Customer"}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase">
                      Order # {o._id.slice(-8).toUpperCase()}
                    </p>
                    <Link
                      to={`/order/${o._id}`}
                      className="font-semibold text-link hover:underline"
                    >
                      View order details &amp; invoice
                    </Link>
                  </div>
                </div>

                {/* Body */}
                <div className="p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`rounded px-2.5 py-0.5 text-xs font-bold ${s.cls}`}>
                        {s.label}
                      </span>
                      {o.returnRequest?.status && o.returnRequest.status !== "none" && (
                        <span
                          className={`rounded px-2.5 py-0.5 text-xs font-bold ${
                            returnStatusLabel[o.returnRequest.status]?.cls || "bg-slate-100"
                          }`}
                        >
                          {returnStatusLabel[o.returnRequest.status]?.label}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/order/${o._id}`}
                        className="rounded-full border border-slate-300 bg-white px-4 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        Track package
                      </Link>
                      {CANCELLABLE.includes(o.status) && (
                        <button
                          type="button"
                          onClick={() => cancelOrder(o._id)}
                          disabled={busyId === o._id}
                          className="flex items-center gap-1 rounded-full border border-red-200 px-3.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <FaTimesCircle /> Cancel items
                        </button>
                      )}
                      {o.status === "delivered" &&
                        (!o.returnRequest?.status || o.returnRequest.status === "none") && (
                          <button
                            type="button"
                            onClick={() => returnOrder(o._id)}
                            disabled={busyId === o._id}
                            className="flex items-center gap-1 rounded-full border border-slate-300 px-3.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                          >
                            <FaUndo size={10} /> Return or replace items
                          </button>
                        )}
                    </div>
                  </div>

                  {/* Items */}
                  <div className="space-y-3">
                    {o.items.map((i, idx) => (
                      <div key={idx} className="flex items-center gap-4">
                        <Link to={`/product/${i.productId}`}>
                          <ProductImage
                            src={i.image}
                            alt={i.title}
                            className="h-16 w-16 rounded border border-slate-100 object-cover"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/product/${i.productId}`}
                            className="line-clamp-1 text-sm font-medium text-link hover:underline"
                          >
                            {i.title}
                          </Link>
                          <p className="text-xs text-slate-500">
                            Qty: {i.qty} · {inr(i.price)} each
                          </p>
                          <button
                            type="button"
                            onClick={() => buyAgain(i)}
                            className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-cta-yellow px-3 py-1 text-xs font-semibold text-slate-900 hover:bg-cta-yellow-hover"
                          >
                            <FaRedoAlt size={10} /> Buy it again
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
