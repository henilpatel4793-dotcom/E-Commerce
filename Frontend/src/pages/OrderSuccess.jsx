import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { FaCheckCircle, FaBoxOpen } from "react-icons/fa";
import client from "../api/client";
import Loader from "../components/Loader";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

export default function OrderSuccess() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    client.get(`/orders/${id}`).then((r) => setOrder(r.data.order));
  }, [id]);

  if (!order) return <Loader />;

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="rounded-md border border-slate-300 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3 text-[#007600]">
          <FaCheckCircle size={28} />
          <div>
            <h1 className="text-xl font-bold">Order placed, thank you!</h1>
            <p className="text-xs text-slate-600">Confirmation has been saved to Your Orders.</p>
          </div>
        </div>

        <div className="mt-4 rounded bg-slate-50 p-3.5 text-xs text-slate-700">
          <p>
            <strong>Shipping to {order.shippingAddress?.fullName || "Customer"}</strong>,{" "}
            {order.shippingAddress?.line1}, {order.shippingAddress?.city} —{" "}
            {order.shippingAddress?.pincode}
          </p>
          {order.estimatedDelivery && (
            <p className="mt-1.5 font-bold text-[#007600]">
              Estimated Delivery:{" "}
              {new Date(order.estimatedDelivery).toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}
            </p>
          )}
        </div>

        <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-xs">
          {order.items.map((i, idx) => (
            <div key={idx} className="flex justify-between text-slate-700">
              <span className="truncate pr-3">
                {i.title} × {i.qty}
              </span>
              <span className="font-medium">{inr(i.price * i.qty)}</span>
            </div>
          ))}
          {order.discountAmount > 0 && (
            <div className="flex justify-between font-semibold text-[#007600]">
              <span>Coupon Discount ({order.couponCode})</span>
              <span>−{inr(order.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
            <span>Order Total</span>
            <span>{inr(order.totalAmount)}</span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            to={`/order/${order._id}`}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-cta-yellow py-2 text-xs font-bold text-slate-900 hover:bg-cta-yellow-hover"
          >
            <FaBoxOpen /> Review or Track Order
          </Link>
          <Link
            to="/products"
            className="inline-flex flex-1 items-center justify-center rounded-full border border-slate-300 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
