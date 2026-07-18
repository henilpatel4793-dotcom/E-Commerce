import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FaCheck, FaTimesCircle, FaBoxOpen, FaTruck, FaShippingFast, FaHome } from "react-icons/fa";
import client from "../api/client";
import Loader from "../components/Loader";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const fmt = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
const fmtDay = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "";

const STAGES = [
  { key: "placed", label: "Order Placed", icon: <FaBoxOpen /> },
  { key: "confirmed", label: "Order Confirmed", icon: <FaCheck /> },
  { key: "shipped", label: "Shipped", icon: <FaShippingFast /> },
  { key: "out_for_delivery", label: "Out for Delivery", icon: <FaTruck /> },
  { key: "delivered", label: "Delivered", icon: <FaHome /> },
];

export default function OrderTracking() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    client
      .get(`/orders/${id}`)
      .then((r) => setOrder(r.data.order))
      .catch((e) => setError(e.message));
  }, [id]);

  if (error)
    return <p className="py-20 text-center text-slate-400">{error}</p>;
  if (!order) return <Loader />;

  const timelineMap = {};
  order.timeline?.forEach((t) => (timelineMap[t.status] = t.at));

  const isCancelled = order.status === "rejected" || order.status === "cancelled";
  const currentIndex = STAGES.findIndex((s) => s.key === order.status);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <nav className="mb-4 text-xs text-slate-400">
        <Link to="/orders" className="hover:text-brand">My Orders</Link> /{" "}
        <span className="text-slate-500">#{order._id.slice(-8).toUpperCase()}</span>
      </nav>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left: items + timeline */}
        <div className="md:col-span-2">
          {/* Items */}
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            {order.items.map((i) => (
              <div key={i.productId} className="flex items-center gap-4">
                <img src={i.image} alt="" className="h-16 w-16 rounded-lg object-cover" />
                <div className="flex-1">
                  <p className="font-semibold text-slate-800">{i.title}</p>
                  <p className="text-sm text-slate-500">
                    Qty: {i.qty} · {inr(i.price)}
                  </p>
                </div>
                <span className="font-bold text-slate-900">{inr(i.price * i.qty)}</span>
              </div>
            ))}
          </div>

          {/* Status timeline */}
          <div className="mt-4 rounded-2xl bg-white p-5 shadow-sm">
            {isCancelled ? (
              <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-red-600">
                <FaTimesCircle size={22} />
                <div>
                  <p className="font-semibold">
                    {order.status === "rejected" ? "Rejected by Seller" : "Order Cancelled"}
                  </p>
                  <p className="text-sm">{fmt(timelineMap[order.status])}</p>
                </div>
              </div>
            ) : (
              <ol className="relative">
                {STAGES.map((stage, i) => {
                  const done = i <= currentIndex;
                  const active = i === currentIndex;
                  const isLast = i === STAGES.length - 1;
                  return (
                    <li key={stage.key} className="flex gap-4 pb-6 last:pb-0">
                      {/* Icon + connector */}
                      <div className="relative flex flex-col items-center">
                        <motion.span
                          initial={false}
                          animate={{ scale: active ? 1.1 : 1 }}
                          className={`z-10 grid h-9 w-9 place-items-center rounded-full text-sm ${
                            done ? "bg-green-500 text-white" : "bg-slate-200 text-slate-400"
                          }`}
                        >
                          {done ? <FaCheck size={13} /> : stage.icon}
                        </motion.span>
                        {!isLast && (
                          <span
                            className={`absolute top-9 h-full w-0.5 ${
                              i < currentIndex ? "bg-green-500" : "bg-slate-200"
                            }`}
                          />
                        )}
                      </div>
                      {/* Text */}
                      <div className={`pt-1 ${done ? "" : "opacity-60"}`}>
                        <p className={`font-semibold ${active ? "text-green-600" : "text-slate-800"}`}>
                          {stage.label}
                        </p>
                        {timelineMap[stage.key] ? (
                          <p className="text-xs text-slate-400">{fmt(timelineMap[stage.key])}</p>
                        ) : isLast ? (
                          <p className="text-xs text-slate-400">
                            Expected by {fmtDay(order.estimatedDelivery)}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-300">Pending</p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>

        {/* Right: delivery + price */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h3 className="mb-3 font-bold text-slate-800">Delivery Details</h3>
            <p className="text-sm text-slate-600">{order.shippingAddress?.line1}</p>
            <p className="text-sm text-slate-600">
              {order.shippingAddress?.city}, {order.shippingAddress?.state} -{" "}
              {order.shippingAddress?.pincode}
            </p>
            <p className="mt-1 text-sm text-slate-500">📞 {order.shippingAddress?.phone}</p>
            {!isCancelled && order.status !== "delivered" && (
              <p className="mt-3 rounded-lg bg-brand/10 px-3 py-2 text-sm font-medium text-brand">
                🚚 Expected delivery by {fmtDay(order.estimatedDelivery)}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h3 className="mb-3 font-bold text-slate-800">Price Details</h3>
            <div className="flex justify-between text-sm text-slate-600">
              <span>Items total</span>
              <span>{inr(order.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-600">
              <span>Delivery</span>
              <span className="text-green-600">FREE</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900">
              <span>Total</span>
              <span>{inr(order.totalAmount)}</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">Paid by: {order.paymentMethod === "ONLINE" ? `Card •••• ${order.cardLast4 || "----"}` : "Cash on Delivery"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
