import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaMoneyBillWave, FaLock, FaCreditCard } from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { useCart } from "../store/cartStore";
import { useAuth } from "../store/authStore";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

// Luhn checksum — standard card-number validity check (works for real test cards too)
const luhnValid = (num) => {
  const digits = num.replace(/\s+/g, "");
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (alt) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    alt = !alt;
  }
  return sum % 10 === 0;
};

const expiryValid = (mmYY) => {
  const m = /^(\d{2})\/(\d{2})$/.exec(mmYY);
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const expiry = new Date(year, month, 0, 23, 59, 59); // last day of expiry month
  return expiry >= now;
};

const formatCardNumber = (v) =>
  v
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(.{4})/g, "$1 ")
    .trim();

const formatExpiry = (v) => {
  const digits = v.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

export default function Checkout() {
  const { items, total, clearCart } = useCart();
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const [placing, setPlacing] = useState(false);
  const [method, setMethod] = useState("COD"); // "COD" | "CARD"
  const [addr, setAddr] = useState({
    line1: "",
    city: "",
    state: "",
    pincode: "",
    phone: "",
  });
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [cardErrors, setCardErrors] = useState({});
  const [addrErrors, setAddrErrors] = useState({});

  const subtotal = total();
  const shipping = subtotal > 499 ? 0 : 49;

  useEffect(() => {
    const savedAddress = user?.addresses?.[0];
    if (!savedAddress) return;

    const timeoutId = window.setTimeout(() => {
      setAddr({
        line1: savedAddress.line1 || "",
        city: savedAddress.city || "",
        state: savedAddress.state || "",
        pincode: savedAddress.pincode || "",
        phone: savedAddress.phone || "",
      });
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [user?.addresses]);

  const phoneValid = (phone) => /^\d{10}$/.test(phone);
  const pincodeValid = (pincode) => /^\d{6}$/.test(pincode);

  const validateAddress = () => {
    const errs = {};
    if (!phoneValid(addr.phone)) errs.phone = "Invalid number — enter a valid 10-digit phone number.";
    if (!pincodeValid(addr.pincode)) errs.pincode = "Invalid pincode — enter exactly 6 digits.";
    setAddrErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateCard = () => {
    const errs = {};
    if (!luhnValid(card.number)) errs.number = "Enter a valid card number.";
    if (!card.name.trim()) errs.name = "Enter the name on the card.";
    if (!expiryValid(card.expiry)) errs.expiry = "Enter a valid, non-expired MM/YY.";
    if (!/^\d{3,4}$/.test(card.cvv)) errs.cvv = "Enter a valid 3 or 4 digit CVV.";
    setCardErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error("Cart is empty");

    if (!validateAddress()) {
      toast.error("Please fix the address details below.");
      return;
    }

    if (method === "CARD" && !validateCard()) {
      toast.error("Please fix the card details below.");
      return;
    }

    setPlacing(true);
    try {
      const normalizedAddress = {
        ...addr,
        pincode: addr.pincode,
        phone: addr.phone,
      };
      const { data } = await client.post("/orders", {
        items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
        shippingAddress: normalizedAddress,
        paymentMethod: method === "CARD" ? "ONLINE" : "COD",
        ...(method === "CARD" ? { cardLast4: card.number.replace(/\s+/g, "").slice(-4) } : {}),
      });
      clearCart();
      if (user) {
        const nextAddresses = [...(user.addresses || [])];
        const idx = nextAddresses.findIndex((a) => String(a.phone || "") === String(normalizedAddress.phone));
        const entry = { ...normalizedAddress, label: "Home" };
        if (idx >= 0) nextAddresses[idx] = entry;
        else nextAddresses.push(entry);
        setUser({ ...user, addresses: nextAddresses });
      }
      toast.success(method === "CARD" ? "Payment successful — order placed!" : "Order placed!");
      navigate(`/order-success/${data.order._id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPlacing(false);
    }
  };

  const field = (name, placeholder, props = {}) => (
    <input
      required
      value={addr[name]}
      onChange={(e) => setAddr({ ...addr, [name]: e.target.value })}
      placeholder={placeholder}
      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand"
      {...props}
    />
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800">Checkout</h1>
      <form onSubmit={placeOrder} className="mt-6 grid gap-8 lg:grid-cols-3">
        {/* Address */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-800">Shipping Address</h2>
            <div className="grid gap-3">
              {field("line1", "Address (House no, street, area)")}
              <div className="grid grid-cols-2 gap-3">
                {field("city", "City")}
                {field("state", "State")}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input
                    required
                    value={addr.pincode}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                      setAddr({ ...addr, pincode: digits });
                      if (addrErrors.pincode) setAddrErrors({});
                    }}
                    placeholder="Pincode"
                    maxLength={6}
                    inputMode="numeric"
                    className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-brand ${
                      addrErrors.pincode ? "border-red-400" : "border-slate-200"
                    }`}
                  />
                  {addrErrors.pincode && <p className="mt-1 text-xs text-red-500">{addrErrors.pincode}</p>}
                </div>
                <div>
                  <input
                    required
                    inputMode="numeric"
                    maxLength={10}
                    value={addr.phone}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setAddr({ ...addr, phone: digits });
                      if (addrErrors.phone) setAddrErrors({});
                    }}
                    placeholder="Phone (10 digits)"
                    className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-brand ${
                      addrErrors.phone ? "border-red-400" : "border-slate-200"
                    }`}
                  />
                  {addrErrors.phone && <p className="mt-1 text-xs text-red-500">{addrErrors.phone}</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-800">Payment Method</h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMethod("COD")}
                className={`flex items-center gap-3 rounded-lg border-2 p-4 text-left transition ${
                  method === "COD" ? "border-brand bg-brand/5" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <FaMoneyBillWave className="text-xl text-brand" />
                <div>
                  <p className="font-semibold text-slate-800">Cash on Delivery</p>
                  <p className="text-xs text-slate-500">Pay when your order arrives.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMethod("CARD")}
                className={`flex items-center gap-3 rounded-lg border-2 p-4 text-left transition ${
                  method === "CARD" ? "border-brand bg-brand/5" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <FaCreditCard className="text-xl text-brand" />
                <div>
                  <p className="font-semibold text-slate-800">Credit / Debit Card</p>
                  <p className="text-xs text-slate-500">Pay securely now.</p>
                </div>
              </button>
            </div>

            {method === "CARD" && (
              <div className="mt-5 grid gap-3 border-t border-slate-100 pt-5">
                <div>
                  <input
                    inputMode="numeric"
                    placeholder="Card Number"
                    value={card.number}
                    onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })}
                    maxLength={23}
                    className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-brand ${
                      cardErrors.number ? "border-red-400" : "border-slate-200"
                    }`}
                  />
                  {cardErrors.number && <p className="mt-1 text-xs text-red-500">{cardErrors.number}</p>}
                </div>

                <div>
                  <input
                    placeholder="Name on Card"
                    value={card.name}
                    onChange={(e) => setCard({ ...card, name: e.target.value })}
                    className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-brand ${
                      cardErrors.name ? "border-red-400" : "border-slate-200"
                    }`}
                  />
                  {cardErrors.name && <p className="mt-1 text-xs text-red-500">{cardErrors.name}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <input
                      inputMode="numeric"
                      placeholder="MM/YY"
                      value={card.expiry}
                      onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })}
                      maxLength={5}
                      className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-brand ${
                        cardErrors.expiry ? "border-red-400" : "border-slate-200"
                      }`}
                    />
                    {cardErrors.expiry && <p className="mt-1 text-xs text-red-500">{cardErrors.expiry}</p>}
                  </div>
                  <div>
                    <input
                      inputMode="numeric"
                      type="password"
                      placeholder="CVV"
                      value={card.cvv}
                      onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                      maxLength={4}
                      className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-brand ${
                        cardErrors.cvv ? "border-red-400" : "border-slate-200"
                      }`}
                    />
                    {cardErrors.cvv && <p className="mt-1 text-xs text-red-500">{cardErrors.cvv}</p>}
                  </div>
                </div>
                <p className="flex items-center gap-1.5 text-xs text-slate-400">
                  <FaLock size={10} /> Your card details are used only to confirm this order and are never stored.
                </p>
              </div>
            )}

            {method === "COD" && (
              <p className="mt-3 text-xs text-slate-400">
                💡 Prefer to pay now? Switch to Card above for instant confirmation.
              </p>
            )}
          </div>
        </div>

        {/* Summary */}
        <div className="h-fit rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800">Your Order</h2>
          <div className="mt-4 max-h-48 space-y-2 overflow-y-auto">
            {items.map((i) => (
              <div key={i.productId} className="flex justify-between text-sm text-slate-600">
                <span className="truncate pr-2">
                  {i.title} × {i.qty}
                </span>
                <span>{inr(i.price * i.qty)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{inr(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span>{shipping === 0 ? "FREE" : inr(shipping)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-900">
              <span>Total</span>
              <span>{inr(subtotal + shipping)}</span>
            </div>
          </div>
          <button
            disabled={placing}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-3 font-semibold text-cream hover:bg-brand-dark disabled:opacity-60"
          >
            <FaLock size={13} />
            {placing ? "Placing order..." : method === "CARD" ? "Pay & Place Order" : "Place Order"}
          </button>
        </div>
      </form>
    </div>
  );
}
