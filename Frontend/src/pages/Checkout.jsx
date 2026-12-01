import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaMoneyBillWave,
  FaLock,
  FaCreditCard,
  FaMobileAlt,
  FaTag,
  FaCheckCircle,
  FaPlus,
} from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { useCart } from "../store/cartStore";
import { useAuth } from "../store/authStore";
import ProductImage from "../components/ProductImage";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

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
  const expiry = new Date(year, month, 0, 23, 59, 59);
  return expiry >= new Date();
};

const formatCardNumber = (v) =>
  v
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(.{4})/g, "$1 ")
    .trim();

const formatExpiry = (v) => {
  const digits = v.replace(/\D/g, "").slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

export default function Checkout() {
  const { items, total, clearCart } = useCart();
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);

  const savedAddresses = user?.addresses || [];
  const defaultIdx = Math.max(
    0,
    savedAddresses.findIndex((a) => a.isDefault)
  );

  const [selectedAddrIdx, setSelectedAddrIdx] = useState(
    savedAddresses.length > 0 ? defaultIdx : -1
  );
  const [addr, setAddr] = useState(() => {
    const init = savedAddresses[defaultIdx];
    if (init) {
      return {
        fullName: init.fullName || user?.name || "",
        label: init.label || "Home",
        line1: init.line1 || "",
        city: init.city || "",
        state: init.state || "",
        pincode: init.pincode || "",
        phone: init.phone || "",
      };
    }
    return {
      fullName: user?.name || "",
      label: "Home",
      line1: "",
      city: "",
      state: "",
      pincode: "",
      phone: "",
    };
  });

  const selectSavedAddress = (idx) => {
    setSelectedAddrIdx(idx);
    const s = savedAddresses[idx];
    if (s) {
      setAddr({
        fullName: s.fullName || user?.name || "",
        label: s.label || "Home",
        line1: s.line1 || "",
        city: s.city || "",
        state: s.state || "",
        pincode: s.pincode || "",
        phone: s.phone || "",
      });
    }
  };
  const [addrErrors, setAddrErrors] = useState({});

  const [method, setMethod] = useState("COD"); // "COD" | "UPI" | "CARD"
  const [upiId, setUpiId] = useState("");
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [cardErrors, setCardErrors] = useState({});

  // Coupons
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [placing, setPlacing] = useState(false);

  const subtotal = total();

  useEffect(() => {
    client
      .get("/coupons/active")
      .then((r) => setAvailableCoupons(r.data.coupons || []))
      .catch(() => {});
  }, []);

  const applyCoupon = async (codeOverride) => {
    const code = String(codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    try {
      const { data } = await client.post("/coupons/validate", { code, subtotal });
      setAppliedCoupon(data);
      setCouponInput(data.code);
      toast.success(`Promo "${data.code}" applied!`);
    } catch (err) {
      setAppliedCoupon(null);
      toast.error(err.message);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const freeShipping = subtotal > 499 || Boolean(appliedCoupon?.freeShipping);
  const shippingFee = items.length === 0 || freeShipping ? 0 : 49;
  const grandTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  const validateAddress = () => {
    const errs = {};
    if (!addr.line1.trim() || !addr.city.trim() || !addr.state.trim()) {
      errs.line1 = "Complete street, city and state are required.";
    }
    if (!/^\d{10}$/.test(addr.phone)) {
      errs.phone = "Enter a valid 10-digit mobile number.";
    }
    if (!/^\d{6}$/.test(addr.pincode)) {
      errs.pincode = "Enter a valid 6-digit pincode.";
    }
    setAddrErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validatePayment = () => {
    if (method === "UPI") {
      if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
        toast.error("Enter a valid UPI ID (e.g. name@okicici)");
        return false;
      }
      return true;
    }
    if (method === "CARD") {
      const errs = {};
      if (!luhnValid(card.number)) errs.number = "Enter a valid card number.";
      if (!card.name.trim()) errs.name = "Enter cardholder name.";
      if (!expiryValid(card.expiry)) errs.expiry = "Enter valid non-expired MM/YY.";
      if (!/^\d{3,4}$/.test(card.cvv)) errs.cvv = "Enter 3 or 4 digit CVV.";
      setCardErrors(errs);
      return Object.keys(errs).length === 0;
    }
    return true;
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error("Your cart is empty");
    if (!validateAddress()) return toast.error("Please check your delivery address");
    if (!validatePayment()) return;

    setPlacing(true);
    try {
      const { data } = await client.post("/orders", {
        items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
        shippingAddress: addr,
        paymentMethod: method === "CARD" ? "ONLINE" : method,
        ...(method === "CARD" ? { cardLast4: card.number.replace(/\s+/g, "").slice(-4) } : {}),
        ...(method === "UPI" ? { upiId: upiId.trim() } : {}),
        ...(appliedCoupon?.code ? { couponCode: appliedCoupon.code } : {}),
      });

      clearCart();
      // Refresh user addresses in auth store
      client
        .get("/auth/me")
        .then((r) => setUser(r.data.user))
        .catch(() => {});

      toast.success("Order placed successfully!");
      navigate(`/order-success/${data.order._id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-lg font-bold text-slate-800">No items in checkout</p>
        <Link to="/products" className="mt-2 inline-block text-sm font-semibold text-link hover:underline">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-4">
      <div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-3">
        <h1 className="text-2xl font-bold text-slate-900">Checkout ({items.length} items)</h1>
        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <FaLock /> Secure Checkout
        </span>
      </div>

      <form onSubmit={placeOrder} className="grid gap-6 lg:grid-cols-12">
        {/* Left: Steps */}
        <div className="space-y-5 lg:col-span-8">
          {/* Step 1: Delivery Address */}
          <div className="rounded-md border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">1. Select a delivery address</h2>

            {savedAddresses.length > 0 && (
              <div className="mt-3 space-y-2">
                {savedAddresses.map((a, i) => (
                  <label
                    key={i}
                    className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 text-xs ${
                      selectedAddrIdx === i
                        ? "border-accent bg-amber-50/40"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="savedAddr"
                      checked={selectedAddrIdx === i}
                      onChange={() => selectSavedAddress(i)}
                      className="mt-0.5 accent-accent"
                    />
                    <div>
                      <p className="font-bold text-slate-900">
                        {a.fullName || user?.name}{" "}
                        <span className="ml-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold">
                          {a.label || "Home"}
                        </span>
                      </p>
                      <p className="mt-0.5 text-slate-600">
                        {a.line1}, {a.city}, {a.state} — {a.pincode} · Phone: {a.phone}
                      </p>
                    </div>
                  </label>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedAddrIdx(-1);
                    setAddr({
                      fullName: user?.name || "",
                      label: "Home",
                      line1: "",
                      city: "",
                      state: "",
                      pincode: "",
                      phone: "",
                    });
                  }}
                  className="flex items-center gap-1.5 text-xs font-semibold text-link hover:underline"
                >
                  <FaPlus size={10} /> Deliver to a new address
                </button>
              </div>
            )}

            {(savedAddresses.length === 0 || selectedAddrIdx === -1) && (
              <div className="mt-4 grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    value={addr.fullName}
                    onChange={(e) => setAddr({ ...addr, fullName: e.target.value })}
                    placeholder="Full name (First and Last name)"
                    className="rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                  <select
                    value={addr.label}
                    onChange={(e) => setAddr({ ...addr, label: e.target.value })}
                    className="rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <input
                  required
                  value={addr.line1}
                  onChange={(e) => setAddr({ ...addr, line1: e.target.value })}
                  placeholder="Flat, House no., Building, Street, Area"
                  className="rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                />
                {addrErrors.line1 && <p className="text-xs text-red-600">{addrErrors.line1}</p>}

                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    value={addr.city}
                    onChange={(e) => setAddr({ ...addr, city: e.target.value })}
                    placeholder="Town / City"
                    className="rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                  <input
                    required
                    value={addr.state}
                    onChange={(e) => setAddr({ ...addr, state: e.target.value })}
                    placeholder="State"
                    className="rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <input
                      required
                      value={addr.pincode}
                      onChange={(e) =>
                        setAddr({ ...addr, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })
                      }
                      placeholder="6-digit Pincode"
                      maxLength={6}
                      inputMode="numeric"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                    />
                    {addrErrors.pincode && (
                      <p className="mt-1 text-xs text-red-600">{addrErrors.pincode}</p>
                    )}
                  </div>
                  <div>
                    <input
                      required
                      value={addr.phone}
                      onChange={(e) =>
                        setAddr({ ...addr, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })
                      }
                      placeholder="10-digit Mobile number"
                      maxLength={10}
                      inputMode="tel"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-accent"
                    />
                    {addrErrors.phone && (
                      <p className="mt-1 text-xs text-red-600">{addrErrors.phone}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Payment Method */}
          <div className="rounded-md border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">2. Payment method</h2>
            <div className="mt-3 space-y-2.5">
              {/* COD */}
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-md border p-3.5 ${
                  method === "COD" ? "border-accent bg-amber-50/40" : "border-slate-200"
                }`}
              >
                <input
                  type="radio"
                  name="payMethod"
                  checked={method === "COD"}
                  onChange={() => setMethod("COD")}
                  className="accent-accent"
                />
                <FaMoneyBillWave className="text-green-600" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Cash on Delivery / Pay on Delivery
                  </p>
                  <p className="text-xs text-slate-500">Cash, UPI &amp; Cards accepted at doorstep</p>
                </div>
              </label>

              {/* UPI */}
              <div
                className={`rounded-md border p-3.5 ${
                  method === "UPI" ? "border-accent bg-amber-50/40" : "border-slate-200"
                }`}
              >
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name="payMethod"
                    checked={method === "UPI"}
                    onChange={() => setMethod("UPI")}
                    className="accent-accent"
                  />
                  <FaMobileAlt className="text-link" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">UPI Apps</p>
                    <p className="text-xs text-slate-500">Google Pay, PhonePe, Paytm, BHIM UPI</p>
                  </div>
                </label>
                {method === "UPI" && (
                  <div className="mt-3 pl-7">
                    <input
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="Enter UPI ID (e.g. aarav@okicici)"
                      className="w-full max-w-xs rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                    />
                  </div>
                )}
              </div>

              {/* Credit / Debit Card */}
              <div
                className={`rounded-md border p-3.5 ${
                  method === "CARD" ? "border-accent bg-amber-50/40" : "border-slate-200"
                }`}
              >
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name="payMethod"
                    checked={method === "CARD"}
                    onChange={() => setMethod("CARD")}
                    className="accent-accent"
                  />
                  <FaCreditCard className="text-slate-700" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">Credit or Debit Card</p>
                    <p className="text-xs text-slate-500">Visa, Mastercard, RuPay</p>
                  </div>
                </label>
                {method === "CARD" && (
                  <div className="mt-3 grid gap-2.5 pl-7 sm:max-w-md">
                    <div>
                      <input
                        value={card.number}
                        onChange={(e) =>
                          setCard({ ...card, number: formatCardNumber(e.target.value) })
                        }
                        placeholder="Card number"
                        inputMode="numeric"
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                      />
                      {cardErrors.number && (
                        <p className="mt-0.5 text-xs text-red-600">{cardErrors.number}</p>
                      )}
                    </div>
                    <div>
                      <input
                        value={card.name}
                        onChange={(e) => setCard({ ...card, name: e.target.value })}
                        placeholder="Name on card"
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                      />
                      {cardErrors.name && (
                        <p className="mt-0.5 text-xs text-red-600">{cardErrors.name}</p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <input
                          value={card.expiry}
                          onChange={(e) =>
                            setCard({ ...card, expiry: formatExpiry(e.target.value) })
                          }
                          placeholder="MM/YY"
                          maxLength={5}
                          className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                        />
                        {cardErrors.expiry && (
                          <p className="mt-0.5 text-xs text-red-600">{cardErrors.expiry}</p>
                        )}
                      </div>
                      <div>
                        <input
                          type="password"
                          value={card.cvv}
                          onChange={(e) =>
                            setCard({
                              ...card,
                              cvv: e.target.value.replace(/\D/g, "").slice(0, 4),
                            })
                          }
                          placeholder="CVV"
                          maxLength={4}
                          className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                        />
                        {cardErrors.cvv && (
                          <p className="mt-0.5 text-xs text-red-600">{cardErrors.cvv}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Step 3: Review Items */}
          <div className="rounded-md border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">3. Review items and delivery</h2>
            <div className="mt-3 divide-y divide-slate-100">
              {items.map((it) => (
                <div key={it.productId} className="flex items-center gap-3 py-2.5">
                  <ProductImage
                    src={it.image}
                    alt={it.title}
                    className="h-14 w-14 rounded border border-slate-100 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{it.title}</p>
                    <p className="text-xs text-slate-500">
                      Qty: {it.qty} × {inr(it.price)}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    {inr(it.price * it.qty)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Order Summary & Promo Code */}
        <div className="h-fit space-y-4 lg:col-span-4">
          <div className="rounded-md border border-slate-200 bg-white p-5">
            <button
              type="submit"
              disabled={placing}
              className="w-full rounded-full bg-cta-yellow py-2.5 text-sm font-bold text-slate-900 shadow-2xs hover:bg-cta-yellow-hover disabled:opacity-60"
            >
              {placing ? "Placing your order..." : "Place your order"}
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-500">
              By placing your order, you agree to ShopZone&apos;s privacy notice and conditions of use.
            </p>

            {/* Coupon Code */}
            <div className="mt-4 border-t border-slate-200 pt-4">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <FaTag className="text-accent" /> Gift cards &amp; promotional codes
              </label>
              <div className="mt-2 flex gap-1.5">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. WELCOME10)"
                  className="flex-1 rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold uppercase outline-none focus:border-accent"
                />
                <button
                  type="button"
                  disabled={applyingCoupon}
                  onClick={() => applyCoupon()}
                  className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                >
                  Apply
                </button>
              </div>

              {appliedCoupon && (
                <div className="mt-2 flex items-center justify-between rounded bg-green-50 px-2.5 py-1.5 text-xs text-green-700">
                  <span className="flex items-center gap-1 font-semibold">
                    <FaCheckCircle /> {appliedCoupon.code} applied
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput("");
                    }}
                    className="text-xs underline"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* Quick apply coupon pills */}
              {availableCoupons.length > 0 && !appliedCoupon && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {availableCoupons.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => applyCoupon(c.code)}
                      className="rounded border border-dashed border-amber-400 bg-amber-50/50 px-2 py-0.5 text-[11px] font-bold text-slate-800 hover:bg-amber-100"
                      title={c.description}
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Price Breakdown */}
            <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-xs text-slate-700">
              <h3 className="text-sm font-bold text-slate-900">Order Summary</h3>
              <div className="flex justify-between">
                <span>Items:</span>
                <span>{inr(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery:</span>
                <span>{shippingFee === 0 ? "FREE" : inr(shippingFee)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between font-semibold text-[#007600]">
                  <span>Promotion Applied ({appliedCoupon?.code}):</span>
                  <span>−{inr(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-lg font-bold text-[#b12704]">
                <span>Order Total:</span>
                <span>{inr(grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
