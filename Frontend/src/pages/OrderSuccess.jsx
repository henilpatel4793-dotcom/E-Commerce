import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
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
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 12 }}
      >
        <FaCheckCircle className="mx-auto text-6xl text-green-500" />
      </motion.div>
      <h1 className="mt-4 text-2xl font-bold text-slate-800">Order Confirmed! 🎉</h1>
      <p className="mt-1 text-slate-500">
        Thank you for shopping with StyleNest. Your order is being processed.
      </p>

      <div className="mt-6 rounded-xl bg-white p-6 text-left shadow-sm">
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Order ID</span>
          <span className="font-mono font-medium text-slate-800">#{order._id.slice(-8)}</span>
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-slate-500">Payment</span>
          <span className="font-medium text-slate-800">{order.paymentMethod === "ONLINE" ? `Card •••• ${order.cardLast4 || "----"}` : "Cash on Delivery"}</span>
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-slate-500">Status</span>
          <span className="font-medium text-amber-600">Order Placed</span>
        </div>
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          {order.items.map((i) => (
            <div key={i.productId} className="flex justify-between text-sm text-slate-600">
              <span>
                {i.title} × {i.qty}
              </span>
              <span>{inr(i.price * i.qty)}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-between border-t border-slate-100 pt-3 font-bold text-slate-900">
          <span>Total</span>
          <span>{inr(order.totalAmount)}</span>
        </div>
      </div>

      <div className="mt-6 flex justify-center gap-3">
        <Link
          to={`/order/${order._id}`}
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand-dark"
        >
          <FaBoxOpen /> Track Order
        </Link>
        <Link
          to="/products"
          className="rounded-lg border border-slate-200 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
