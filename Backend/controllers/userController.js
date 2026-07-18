import User from "../models/User.js";

// GET /api/users/wishlist
export const getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate("wishlist");
    res.json({ wishlist: user.wishlist });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/wishlist/ids  — lightweight list of wishlisted product ids
export const getWishlistIds = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("wishlist");
    res.json({ ids: user.wishlist });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/wishlist/:productId  — toggle
export const toggleWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const user = await User.findById(req.user._id);
    const idx = user.wishlist.findIndex((p) => p.toString() === productId);
    if (idx >= 0) user.wishlist.splice(idx, 1);
    else user.wishlist.push(productId);
    await user.save();
    res.json({ wishlist: user.wishlist });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/address
export const addAddress = async (req, res, next) => {
  try {
    const phone = String(req.body?.phone || "").trim();
    const pincode = String(req.body?.pincode || "").trim();
    if (!/^\d{10}$/.test(phone)) {
      return res.status(400).json({
        message: "Invalid number — please enter a valid 10-digit phone number.",
      });
    }
    if (!/^\d{6}$/.test(pincode)) {
      return res.status(400).json({ message: "Invalid pincode — pincode must be exactly 6 digits." });
    }

    const user = await User.findById(req.user._id);
    const normalized = { ...req.body, phone, pincode, label: req.body?.label || "Home" };
    const existingIndex = user.addresses.findIndex((addr) => {
      const sameContact = String(addr.phone || "") === phone;
      const sameLocation = String(addr.line1 || "") === String(normalized.line1 || "");
      return sameContact && sameLocation;
    });

    if (existingIndex >= 0) {
      user.addresses[existingIndex] = normalized;
    } else {
      user.addresses.push(normalized);
    }

    await user.save();
    res.json({ addresses: user.addresses });
  } catch (err) {
    next(err);
  }
};
