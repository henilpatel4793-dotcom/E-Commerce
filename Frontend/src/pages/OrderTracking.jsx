import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  FaCheck,
  FaTimesCircle,
  FaBoxOpen,
  FaTruck,
  FaShippingFast,
  FaHome,
  FaPrint,
} from "react-icons/fa";
import client from "../api/client";
import ProductImage from "../components/ProductImage";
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
  { key: "placed", label: "Ordered", icon: <FaBoxOpen /> },
  { key: "confirmed", label: "Seller Confirmed", icon: <FaCheck /> },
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

  if (error) return <p className="py-20 text-center text-slate-500">{error}</p>;
  if (!order) return <Loader />;

  const timelineMap = {};
  order.timeline?.forEach((t) => {
    timelineMap[t.status] = t.at;
  });

  const isCancelled = order.status === "rejected" || order.status === "cancelled";
  const currentIndex = STAGES.findIndex((s) => s.key === order.status);
  const computedSubtotal =
    order.itemsSubtotal || order.items.reduce((s, i) => s + i.price * i.qty, 0);
  const shippingFee = order.shippingFee ?? 0;
  const discountAmount = order.discountAmount ?? 0;

  const paymentLabel =
    order.paymentMethod === "ONLINE"
      ? `Card ending in ${order.cardLast4 || "----"}`
      : order.paymentMethod === "UPI"
      ? `UPI (${order.upiId || "Verified"})`
      : "Pay on Delivery (Cash/UPI)";

  return (
    <div className="mx-auto max-w-5xl px-3 py-6 sm:px-4">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav className="text-xs text-slate-500">
          <Link to="/account" className="hover:underline">Your Account</Link> ›{" "}
          <Link to="/orders" className="hover:underline">Your Orders</Link> ›{" "}
          <span className="font-semibold text-accent">
            Order #{order._id.slice(-8).toUpperCase()}
          </span>
        </nav>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <FaPrint /> Print Tax Invoice
        </button>
      </div>

      {/* Top Summary Strip */}
      <div className="mb-5 rounded-md border border-slate-300 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Order Details #{order._id.slice(-8).toUpperCase()}
            </h1>
            <p className="text-xs text-slate-500">
              Ordered on{" "}
              {new Date(order.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <span className="rounded bg-slate-100 px-3 py-1 text-xs font-bold uppercase text-slate-700">
            Payment: {order.paymentStatus}
          </span>
        </div>

        <div className="mt-4 grid gap-6 text-xs sm:grid-cols-3">
          <div>
            <h3 className="font-bold text-slate-900">Shipping Address</h3>
            <p className="mt-1 font-medium text-slate-800">
              {order.shippingAddress?.fullName}
            </p>
            <p className="text-slate-600">{order.shippingAddress?.line1}</p>
            <p className="text-slate-600">
              {order.shippingAddress?.city}, {order.shippingAddress?.state}{" "}
              {order.shippingAddress?.pincode}
            </p>
            <p className="mt-1 text-slate-600">Phone: {order.shippingAddress?.phone}</p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900">Payment Method</h3>
            <p className="mt-1 text-slate-700">{paymentLabel}</p>
            {order.couponCode && (
              <p className="mt-1 font-semibold text-[#007600]">
                Promo Code: {order.couponCode}
              </p>
            )}
          </div>

          <div>
            <h3 className="font-bold text-slate-900">Order Summary</h3>
            <div className="mt-1 space-y-1 text-slate-600">
              <div className="flex justify-between">
                <span>Item(s) Subtotal:</span>
                <span>{inr(computedSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping:</span>
                <span>{shippingFee === 0 ? "FREE" : inr(shippingFee)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#007600]">
                  <span>Promotion Applied:</span>
                  <span>−{inr(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-1 text-sm font-bold text-slate-900">
                <span>Grand Total:</span>
                <span>{inr(order.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Package Tracking + Items */}
      <div className="grid gap-5 md:grid-cols-12">
        <div className="rounded-md border border-slate-300 bg-white p-5 md:col-span-7">
          <h2 className="mb-4 text-base font-bold text-slate-900">Shipment Tracking</h2>
          {isCancelled ? (
            <div className="flex items-center gap-3 rounded-md bg-red-50 p-4 text-red-700">
              <FaTimesCircle size={20} />
              <div>
                <p className="text-sm font-bold">
                  {order.status === "rejected" ? "Order Rejected by Seller" : "Order Cancelled"}
                </p>
                <p className="text-xs">{fmt(timelineMap[order.status])}</p>
              </div>
            </div>
          ) : (
            <>
              {order.status !== "delivered" && order.estimatedDelivery && (
                <p className="mb-4 rounded bg-green-50 px-3 py-2 text-xs font-bold text-[#007600]">
                  Arriving by {fmtDay(order.estimatedDelivery)}
                </p>
              )}
              <ol className="relative ml-1">
                {STAGES.map((stage, i) => {
                  const done = i <= currentIndex;
                  const active = i === currentIndex;
                  const isLast = i === STAGES.length - 1;
                  return (
                    <li key={stage.key} className="flex gap-4 pb-6 last:pb-0">
                      <div className="relative flex flex-col items-center">
                        <span
                          className={`z-10 grid h-8 w-8 place-items-center rounded-full text-xs ${
                            done ? "bg-[#007600] text-white" : "bg-slate-200 text-slate-500"
                          }`}
                        >
                          {done ? <FaCheck size={11} /> : stage.icon}
                        </span>
                        {!isLast && (
                          <span
                            className={`absolute top-8 h-full w-0.5 ${
                              i < currentIndex ? "bg-[#007600]" : "bg-slate-200"
                            }`}
                          />
                        )}
                      </div>
                      <div className={done ? "" : "opacity-55"}>
                        <p
                          className={`text-sm font-bold ${
                            active ? "text-[#007600]" : "text-slate-900"
                          }`}
                        >
                          {stage.label}
                        </p>
                        <p className="text-xs text-slate-500">
                          {timelineMap[stage.key]
                            ? fmt(timelineMap[stage.key])
                            : isLast && order.estimatedDelivery
                            ? `Expected ${fmtDay(order.estimatedDelivery)}`
                            : "Upcoming"}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>

        <div className="rounded-md border border-slate-300 bg-white p-5 md:col-span-5">
          <h2 className="mb-3 text-base font-bold text-slate-900">
            Items in this shipment ({order.items.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {order.items.map((i, idx) => (
              <div key={idx} className="flex items-center gap-3 py-3 first:pt-0">
                <Link to={`/product/${i.productId}`}>
                  <ProductImage
                    src={i.image}
                    alt={i.title}
                    className="h-14 w-14 rounded border border-slate-100 object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/product/${i.productId}`}
                    className="line-clamp-2 text-xs font-semibold text-link hover:underline"
                  >
                    {i.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Qty: {i.qty} × {inr(i.price)}
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-900">
                  {inr(i.price * i.qty)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
