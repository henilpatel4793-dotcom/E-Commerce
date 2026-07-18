import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaBoxOpen, FaTimesCircle, FaUndo } from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import Loader from "../components/Loader";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

const statusInfo = {
  placed: { label: "Order Placed", cls: "text-amber-600 bg-amber-50" },
  confirmed: { label: "Confirmed", cls: "text-brand bg-brand/10" },
  shipped: { label: "Shipped", cls: "text-blue-600 bg-blue-50" },
  out_for_delivery: { label: "Out for Delivery", cls: "text-blue-600 bg-blue-50" },
  delivered: { label: "Delivered", cls: "text-green-600 bg-green-50" },
  rejected: { label: "Rejected", cls: "text-red-600 bg-red-50" },
  cancelled: { label: "Cancelled", cls: "text-red-600 bg-red-50" },
};

// Order hasn't shipped yet — still cancellable.
const CANCELLABLE = ["placed", "confirmed"];

const returnStatusLabel = {
  requested: { label: "Return Requested", cls: "text-amber-600 bg-amber-50" },
  approved: { label: "Return Approved", cls: "text-brand bg-brand/10" },
  rejected: { label: "Return Rejected", cls: "text-red-600 bg-red-50" },
  refunded: { label: "Refunded", cls: "text-green-600 bg-green-50" },
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = () =>
    client
      .get("/orders/mine")
      .then((r) => setOrders(r.data.orders))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const cancelOrder = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Cancel this order? This can't be undone.")) return;
    setBusyId(id);
    try {
      await client.patch(`/orders/${id}/cancel`, { reason: "Cancelled by customer from My Orders" });
      toast.success("Order cancelled");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const returnOrder = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Request a return/refund for this order?")) return;
    setBusyId(id);
    try {
      await client.patch(`/orders/${id}/return`, { reason: "Return requested by customer from My Orders" });
      toast.success("Return/refund request submitted");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Loader />;

  if (orders.length === 0)
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <FaBoxOpen className="mx-auto text-5xl text-slate-300" />
        <h2 className="mt-4 text-xl font-bold text-slate-700">No orders yet</h2>
        <Link
          to="/products"
          className="mt-6 inline-block rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark"
        >
          Start Shopping
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800">My Orders</h1>
      <div className="mt-6 space-y-4">
        {orders.map((o) => {
          const s = statusInfo[o.status] || { label: o.status, cls: "bg-slate-100 text-slate-600" };
          return (
            <Link
              to={`/order/${o._id}`}
              key={o._id}
              className="block rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Order #{o._id.slice(-8).toUpperCase()}
                  </p>
                  <p className="text-xs text-slate-400">
                    {new Date(o.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {o.returnRequest?.status && o.returnRequest.status !== "none" && (
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        returnStatusLabel[o.returnRequest.status]?.cls || "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {returnStatusLabel[o.returnRequest.status]?.label || o.returnRequest.status}
                    </span>
                  )}
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${s.cls}`}>
                    {s.label}
                  </span>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {o.items.map((i) => (
                  <div key={i.productId} className="flex items-center gap-3">
                    <img src={i.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
                    <span className="flex-1 text-sm text-slate-600">
                      {i.title} × {i.qty}
                    </span>
                    <span className="text-sm font-medium">{inr(i.price * i.qty)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-sm text-slate-500">{o.paymentMethod === "ONLINE" ? `Card •••• ${o.cardLast4 || "----"}` : "Cash on Delivery"}</span>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-900">{inr(o.totalAmount)}</span>
                  <span className="text-sm font-medium text-brand">Track →</span>
                </div>
              </div>

              {(CANCELLABLE.includes(o.status) ||
                (o.status === "delivered" && (!o.returnRequest?.status || o.returnRequest.status === "none"))) && (
                <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-3">
                  {CANCELLABLE.includes(o.status) && (
                    <button
                      onClick={(e) => cancelOrder(e, o._id)}
                      disabled={busyId === o._id}
                      className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      <FaTimesCircle /> {busyId === o._id ? "Cancelling…" : "Cancel Order"}
                    </button>
                  )}
                  {o.status === "delivered" && (!o.returnRequest?.status || o.returnRequest.status === "none") && (
                    <button
                      onClick={(e) => returnOrder(e, o._id)}
                      disabled={busyId === o._id}
                      className="flex items-center gap-1.5 rounded-lg border border-brand/30 px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/5 disabled:opacity-60"
                    >
                      <FaUndo /> {busyId === o._id ? "Submitting…" : "Return Order"}
                    </button>
                  )}
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
