import Coupon from "../models/Coupon.js";

export async function evaluateCoupon(rawCode, subtotal) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) return { valid: false, discountAmount: 0, freeShipping: false };

  const coupon = await Coupon.findOne({ code, active: true }).lean();
  if (!coupon) {
    throw httpError(400, `Promo code "${code}" is invalid or inactive.`);
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    throw httpError(400, `Promo code "${code}" has expired.`);
  }
  if (subtotal < (coupon.minOrder || 0)) {
    throw httpError(
      400,
      `Promo code "${code}" requires a minimum order of ₹${Number(coupon.minOrder).toLocaleString("en-IN")}.`
    );
  }

  let discountAmount = 0;
  let freeShipping = false;

  if (coupon.type === "percent") {
    discountAmount = Math.round((subtotal * coupon.value) / 100);
    if (coupon.maxDiscount > 0) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
  } else if (coupon.type === "flat") {
    discountAmount = Math.min(subtotal, coupon.value);
  } else if (coupon.type === "freeship") {
    freeShipping = true;
  }

  return {
    valid: true,
    code: coupon.code,
    description: coupon.description,
    type: coupon.type,
    discountAmount,
    freeShipping,
  };
}

// GET /api/coupons/active
export const getActiveCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find({ active: true }).sort({ minOrder: 1 }).lean();
    res.json({ coupons });
  } catch (err) {
    next(err);
  }
};

// POST /api/coupons/validate  { code, subtotal }
export const validateCoupon = async (req, res, next) => {
  try {
    const subtotal = Math.max(0, Number(req.body?.subtotal) || 0);
    const result = await evaluateCoupon(req.body?.code, subtotal);
    res.json(result);
  } catch (err) {
    next(err);
  }
};

function httpError(status, message) {
  const e = new Error(message);
  e.statusCode = status;
  return e;
}
